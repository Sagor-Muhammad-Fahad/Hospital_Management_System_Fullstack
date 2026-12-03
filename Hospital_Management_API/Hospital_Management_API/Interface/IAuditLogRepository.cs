using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="AuditLog"/>.
    /// </summary>
    public interface IAuditLogRepository : IRepository<AuditLog>
    {
        Task<IEnumerable<AuditLog>> GetByUserAsync(int userId);
        Task<IEnumerable<AuditLog>> GetByEntityAsync(string entityName, string? entityId = null);
        Task<IEnumerable<AuditLog>> GetByActionAsync(string action);
        Task<IEnumerable<AuditLog>> GetByDateRangeAsync(DateTime from, DateTime to);
        Task LogAsync(int? userId, string action, string entityName, string? entityId,
                      string? oldValues = null, string? newValues = null,
                      string? ipAddress = null, string? userAgent = null);
    }
}
