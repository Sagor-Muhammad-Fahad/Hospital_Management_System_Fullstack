using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="FileAttachment"/>.
    /// </summary>
    public interface IFileRepository : IRepository<FileAttachment>
    {
        Task<IEnumerable<FileAttachment>> GetByEntityAsync(string entityType, int entityId);
        Task<IEnumerable<FileAttachment>> GetByUploaderAsync(int userId);
        Task<IEnumerable<FileAttachment>> GetByFileTypeAsync(string fileType);
    }
}
