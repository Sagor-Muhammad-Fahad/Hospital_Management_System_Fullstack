using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.AspNetCore.Identity;

namespace HMS.Data.Entities
{
    public enum PreferredLanguage
    {
        Bangla,
        English
    }

    /// <summary>
    /// Application user — extends ASP.NET Identity's <see cref="IdentityUser{TKey}"/>
    /// with HMS-specific fields. Built-in properties inherited: Id, UserName, Email,
    /// PhoneNumber, PasswordHash, EmailConfirmed, PhoneNumberConfirmed, etc.
    /// </summary>
    public class User : IdentityUser<int>
    {
        public PreferredLanguage PreferredLanguage { get; set; } = PreferredLanguage.Bangla;

        public bool IsActive { get; set; } = true;

      
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }

        public DateTime? LastLoginAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; set; }

        // Navigation
        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
        public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
        public Patient? Patient { get; set; }
        public Doctor? Doctor { get; set; }
        public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
    }

    /// <summary>
    /// Application role — extends ASP.NET Identity's <see cref="IdentityRole{TKey}"/>.
    /// Built-in properties inherited: Id, Name, NormalizedName, ConcurrencyStamp.
    /// </summary>
    public class Role : IdentityRole<int>
    {
        // Admin, Doctor, Patient, Receptionist, Pharmacist, LabTechnician, Nurse, Accountant
        [MaxLength(200)]
        public string? Description { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    }

    /// <summary>
    /// Many-to-many join entity between User and Role — extends
    /// <see cref="IdentityUserRole{TKey}"/> which already provides UserId and RoleId.
    /// </summary>
    public class UserRole : IdentityUserRole<int>
    {
        public DateTime AssignedAt { get; set; } = DateTime.Now;

        // Navigation properties (not provided by IdentityUserRole by default)
        public User User { get; set; } = null!;
        public Role Role { get; set; } = null!;
    }

    public class RefreshToken
    {
        public int RefreshTokenId { get; set; }

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        [Required, MaxLength(500)]
        public string Token { get; set; } = string.Empty;

        public DateTime ExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        [MaxLength(50)]
        public string? CreatedByIp { get; set; }

        public DateTime? RevokedAt { get; set; }

        [MaxLength(50)]
        public string? RevokedByIp { get; set; }

        [MaxLength(500)]
        public string? ReplacedByToken { get; set; }

        [NotMapped]
        public bool IsActive => RevokedAt == null && DateTime.Now < ExpiresAt;
    }
}
