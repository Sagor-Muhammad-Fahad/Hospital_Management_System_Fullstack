using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HMS.Data;
using HMS.Data.Entities;
using HMS.ViewModels.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<User> _userManager;
        private readonly RoleManager<Role> _roleManager;
        private readonly IConfiguration _configuration;
        private readonly ApplicationDbContext _context;

        public AuthController(
            UserManager<User> userManager,
            RoleManager<Role> roleManager,
            IConfiguration configuration,
            ApplicationDbContext context)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _context = context;
        }

        // ── POST /api/auth/register ─────────────────────────────────────
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            model.Username = model.Username.Trim();
            model.Email = model.Email.Trim();
            model.PhoneNumber = model.PhoneNumber.Trim();

            var normEmail = model.Email.ToUpperInvariant();
            var normUser = model.Username.ToUpperInvariant();

            // Check duplicate Email, Username, and PhoneNumber (including soft-deleted rows)
            var conflictingUsers = await _context.Users
                .IgnoreQueryFilters()
                .Where(u => u.Email == model.Email
                         || u.NormalizedEmail == normEmail
                         || u.UserName == model.Username
                         || u.NormalizedUserName == normUser
                         || u.PhoneNumber == model.PhoneNumber)
                .ToListAsync();

            foreach (var existing in conflictingUsers.Where(u => !u.IsDeleted))
            {
                if (string.Equals(existing.Email, model.Email, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(existing.NormalizedEmail, normEmail, StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { Message = "Email is already registered." });
                }

                if (string.Equals(existing.UserName, model.Username, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(existing.NormalizedUserName, normUser, StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { Message = "Username is already taken." });
                }

                if (string.Equals(existing.PhoneNumber, model.PhoneNumber, StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { Message = "Phone number is already registered." });
                }
            }

            // Free unique index values held by soft-deleted users so re-registration does not fail
            var deletedConflicts = conflictingUsers.Where(u => u.IsDeleted).ToList();
            if (deletedConflicts.Count > 0)
            {
                foreach (var delUser in deletedConflicts)
                {
                    var suffix = $"_del_{delUser.Id}";
                    if (string.Equals(delUser.Email, model.Email, StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(delUser.NormalizedEmail, normEmail, StringComparison.OrdinalIgnoreCase))
                    {
                        delUser.Email = $"del_{delUser.Id}_{delUser.Email}";
                        delUser.NormalizedEmail = delUser.Email.ToUpperInvariant();
                    }
                    if (string.Equals(delUser.UserName, model.Username, StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(delUser.NormalizedUserName, normUser, StringComparison.OrdinalIgnoreCase))
                    {
                        var newName = $"{delUser.UserName}{suffix}";
                        delUser.UserName = newName.Length > 50 ? newName[..50] : newName;
                        delUser.NormalizedUserName = delUser.UserName.ToUpperInvariant();
                    }
                    if (string.Equals(delUser.PhoneNumber, model.PhoneNumber, StringComparison.OrdinalIgnoreCase))
                    {
                        delUser.PhoneNumber = $"DEL-{delUser.Id}";
                    }
                }
                await _context.SaveChangesAsync();
            }

            // Check if there are no users in the database before creating the new user
            bool isFirstUser = !await _context.Users.AnyAsync();

            var user = new User
            {
                UserName = model.Username,
                Email = model.Email,
                PhoneNumber = model.PhoneNumber,
                PreferredLanguage = model.PreferredLanguage,
                CreatedAt = DateTime.Now
            };

            IdentityResult result;
            try
            {
                result = await _userManager.CreateAsync(user, model.Password);
            }
            catch (DbUpdateException)
            {
                return BadRequest(new { Message = "Username, email, or phone number is already registered." });
            }

            if (!result.Succeeded)
                return BadRequest(new { Message = string.Join(" ", result.Errors.Select(e => e.Description)), Errors = result.Errors.Select(e => e.Description) });

            // First registered user receives Admin role; all subsequent users receive User role
            var roleName = isFirstUser ? "Admin" : "User";
            if (!await _roleManager.RoleExistsAsync(roleName))
            {
                await _roleManager.CreateAsync(new Role
                {
                    Name = roleName,
                    Description = isFirstUser ? "System administrator role" : "Default user role"
                });
            }
            await _userManager.AddToRoleAsync(user, roleName);
            await TryLinkPatientAccountAsync(user);

            return Ok(new { Message = "Registration successful." });
        }

        // ── POST /api/auth/login ────────────────────────────────────────
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var user = await _userManager.FindByEmailAsync(model.Email);
            if (user == null || !user.IsActive || user.IsDeleted)
                return Unauthorized(new { Message = "Invalid email or password." });

            var passwordValid = await _userManager.CheckPasswordAsync(user, model.Password);
            if (!passwordValid)
                return Unauthorized(new { Message = "Invalid email or password." });

            // Update last login
            user.LastLoginAt = DateTime.Now;
            await _userManager.UpdateAsync(user);
            await TryLinkPatientAccountAsync(user);

            var roles = await _userManager.GetRolesAsync(user);
            var accessToken = GenerateJwtToken(user, roles);
            var refreshToken = GenerateRefreshToken(user.Id);

            await _context.RefreshTokens.AddAsync(refreshToken);
            await _context.SaveChangesAsync();

            return Ok(new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken.Token,
                ExpiresAt = DateTime.Now.AddMinutes(
                    double.Parse(_configuration["JwtSettings:AccessTokenExpirationMinutes"]!)),
                User = MapToUserDto(user, roles)
            });
        }

        // ── POST /api/auth/refresh-token ────────────────────────────────
        [HttpPost("refresh-token")]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequestDto model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var existingToken = await _context.RefreshTokens
                .Include(rt => rt.User)
                .FirstOrDefaultAsync(rt => rt.Token == model.RefreshToken);

            if (existingToken == null || !existingToken.IsActive)
                return Unauthorized(new { Message = "Invalid or expired refresh token." });

            // Revoke old token
            existingToken.RevokedAt = DateTime.Now;
            existingToken.RevokedByIp = HttpContext.Connection.RemoteIpAddress?.ToString();

            var user = existingToken.User;
            var roles = await _userManager.GetRolesAsync(user);

            // Generate new tokens
            var newAccessToken = GenerateJwtToken(user, roles);
            var newRefreshToken = GenerateRefreshToken(user.Id);
            newRefreshToken.CreatedByIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            existingToken.ReplacedByToken = newRefreshToken.Token;

            await _context.RefreshTokens.AddAsync(newRefreshToken);
            await _context.SaveChangesAsync();

            return Ok(new AuthResponseDto
            {
                AccessToken = newAccessToken,
                RefreshToken = newRefreshToken.Token,
                ExpiresAt = DateTime.Now.AddMinutes(
                    double.Parse(_configuration["JwtSettings:AccessTokenExpirationMinutes"]!)),
                User = MapToUserDto(user, roles)
            });
        }

        // ── POST /api/auth/revoke-token ─────────────────────────────────
        [Authorize]
        [HttpPost("revoke-token")]
        public async Task<IActionResult> RevokeToken([FromBody] RefreshTokenRequestDto model)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var existingToken = await _context.RefreshTokens
                .FirstOrDefaultAsync(rt => rt.Token == model.RefreshToken);

            if (existingToken == null)
                return NotFound(new { Message = "Token not found." });

            existingToken.RevokedAt = DateTime.Now;
            existingToken.RevokedByIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            await _context.SaveChangesAsync();

            return Ok(new { Message = "Token revoked successfully." });
        }

        // ── GET /api/auth/me ────────────────────────────────────────────
        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> GetCurrentUser()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                return NotFound();

            var roles = await _userManager.GetRolesAsync(user);
            return Ok(MapToUserDto(user, roles));
        }

        // ── PUT /api/auth/profile ───────────────────────────────────────
        [Authorize]
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto model)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out var userId))
                return Unauthorized(new { Message = "User not authenticated." });

            var user = await _userManager.FindByIdAsync(userIdStr);
            if (user == null || user.IsDeleted)
                return NotFound(new { Message = "User not found." });

            // 1. Handle password change if requested
            if (!string.IsNullOrWhiteSpace(model.NewPassword))
            {
                if (string.IsNullOrWhiteSpace(model.CurrentPassword))
                {
                    return BadRequest(new { Message = "Current password is required to set a new password." });
                }

                var pwResult = await _userManager.ChangePasswordAsync(
                    user,
                    model.CurrentPassword,
                    model.NewPassword.Trim());

                if (!pwResult.Succeeded)
                {
                    return BadRequest(new
                    {
                        Message = string.Join(" ", pwResult.Errors.Select(e => e.Description)),
                        Errors = pwResult.Errors.Select(e => e.Description)
                    });
                }
            }

            // 2. Update name / username
            var first = model.FirstName?.Trim() ?? string.Empty;
            var last = model.LastName?.Trim() ?? string.Empty;
            var combinedName = $"{first} {last}".Trim();
            if (string.IsNullOrWhiteSpace(combinedName) && !string.IsNullOrWhiteSpace(model.Username))
            {
                combinedName = model.Username.Trim();
            }

            if (!string.IsNullOrWhiteSpace(combinedName) &&
                !string.Equals(user.UserName, combinedName, StringComparison.Ordinal))
            {
                var normUser = combinedName.ToUpperInvariant();
                var nameTaken = await _context.Users
                    .AnyAsync(u => u.Id != userId && !u.IsDeleted && u.NormalizedUserName == normUser);

                if (nameTaken)
                {
                    return BadRequest(new { Message = "That name/username is already in use by another account." });
                }

                user.UserName = combinedName.Length > 50 ? combinedName[..50] : combinedName;
                user.NormalizedUserName = user.UserName.ToUpperInvariant();
            }

            // 3. Update phone number
            if (!string.IsNullOrWhiteSpace(model.PhoneNumber))
            {
                var phone = model.PhoneNumber.Trim();
                if (!string.Equals(user.PhoneNumber, phone, StringComparison.OrdinalIgnoreCase))
                {
                    var phoneTaken = await _context.Users
                        .AnyAsync(u => u.Id != userId && !u.IsDeleted && u.PhoneNumber == phone);

                    if (phoneTaken)
                    {
                        return BadRequest(new { Message = "Phone number is already registered to another user." });
                    }

                    user.PhoneNumber = phone;
                }
            }

            // 4. Update preferred language
            if (model.PreferredLanguage.HasValue)
            {
                user.PreferredLanguage = model.PreferredLanguage.Value;
            }

            user.UpdatedAt = DateTime.Now;

            // Also sync linked Patient or Doctor profile if one exists for this user
            var linkedPatient = await _context.Patients.FirstOrDefaultAsync(p => p.UserId == userId);
            if (linkedPatient != null)
            {
                if (!string.IsNullOrWhiteSpace(first)) linkedPatient.FirstName = first;
                if (!string.IsNullOrWhiteSpace(last)) linkedPatient.LastName = last;
                if (!string.IsNullOrWhiteSpace(model.PhoneNumber)) linkedPatient.PhoneNumber = model.PhoneNumber.Trim();
            }

            var linkedDoctor = await _context.Doctors.FirstOrDefaultAsync(d => d.UserId == userId);
            if (linkedDoctor != null)
            {
                if (!string.IsNullOrWhiteSpace(first)) linkedDoctor.FirstName = first;
                if (!string.IsNullOrWhiteSpace(last)) linkedDoctor.LastName = last;
                if (!string.IsNullOrWhiteSpace(model.PhoneNumber)) linkedDoctor.PhoneNumber = model.PhoneNumber.Trim();
            }

            await _context.SaveChangesAsync();

            var roles = await _userManager.GetRolesAsync(user);
            return Ok(MapToUserDto(user, roles));
        }

        // ── Private helpers ─────────────────────────────────────────────

        private string GenerateJwtToken(User user, IList<string> roles)
        {
            var jwtSettings = _configuration.GetSection("JwtSettings");
            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings["SecretKey"]!));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(ClaimTypes.Name, user.UserName!),
                new(ClaimTypes.Email, user.Email!),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.Now.AddMinutes(
                    double.Parse(jwtSettings["AccessTokenExpirationMinutes"]!)),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private static RefreshToken GenerateRefreshToken(int userId)
        {
            return new RefreshToken
            {
                UserId = userId,
                Token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64)),
                ExpiresAt = DateTime.Now.AddDays(7),
                CreatedAt = DateTime.Now
            };
        }

        private async Task TryLinkPatientAccountAsync(User user)
        {
            var alreadyLinked = await _context.Patients.AnyAsync(p => p.UserId == user.Id);
            if (alreadyLinked) return;

            var normPhone = LabController.NormalizeBdMobile(user.PhoneNumber);
            var normEmail = user.Email?.Trim().ToLowerInvariant();

            var unlinkedCandidates = await _context.Patients
                .Where(p => p.UserId == null && p.IsActive && (
                    (!string.IsNullOrEmpty(normEmail) && p.Email != null && p.Email.ToLower() == normEmail) ||
                    (!string.IsNullOrEmpty(normPhone) && p.PhoneNumber.Contains(normPhone.Substring(Math.Max(0, normPhone.Length - 8))))
                ))
                .ToListAsync();

            var matched = unlinkedCandidates.FirstOrDefault(p =>
                (!string.IsNullOrEmpty(normPhone) && LabController.NormalizeBdMobile(p.PhoneNumber) == normPhone) ||
                (!string.IsNullOrEmpty(normEmail) && !string.IsNullOrWhiteSpace(p.Email) &&
                 string.Equals(p.Email.Trim(), normEmail, StringComparison.OrdinalIgnoreCase)));

            if (matched != null)
            {
                matched.UserId = user.Id;
                await _context.SaveChangesAsync();
            }
        }

        private static UserDto MapToUserDto(User user, IList<string> roles)
        {
            return new UserDto
            {
                UserId = user.Id,
                Username = user.UserName!,
                FullName = user.UserName!,
                Email = user.Email!,
                PhoneNumber = user.PhoneNumber ?? string.Empty,
                IsActive = user.IsActive,
                PreferredLanguage = user.PreferredLanguage,
                Roles = roles.ToList()
            };
        }
    }
}
