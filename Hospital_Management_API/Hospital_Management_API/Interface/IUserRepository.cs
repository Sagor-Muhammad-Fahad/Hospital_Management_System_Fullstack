using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="User"/> and related identity entities.
    /// </summary>
    public interface IUserRepository : IRepository<User>
    {
        // ── User lookups ────────────────────────────────────────────────
        Task<User?> GetByUsernameAsync(string username);
        Task<User?> GetByEmailAsync(string email);
        Task<User?> GetByPhoneNumberAsync(string phoneNumber);
        Task<User?> GetUserWithRolesAsync(int userId);

        // ── Role management ─────────────────────────────────────────────
        Task<IEnumerable<Role>> GetAllRolesAsync();
        Task<Role?> GetRoleByNameAsync(string roleName);
        Task AssignRoleAsync(int userId, int roleId);
        Task RemoveRoleAsync(int userId, int roleId);
        Task<IEnumerable<User>> GetUsersByRoleAsync(string roleName);

        // ── Refresh tokens ──────────────────────────────────────────────
        Task<RefreshToken?> GetRefreshTokenAsync(string token);
        Task AddRefreshTokenAsync(RefreshToken refreshToken);
        Task RevokeRefreshTokenAsync(string token, string? revokedByIp = null);
    }
}
