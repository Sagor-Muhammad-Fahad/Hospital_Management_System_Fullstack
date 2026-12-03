using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class FileRepository : Repository<FileAttachment>, IFileRepository
    {
        public FileRepository(ApplicationDbContext context) : base(context) { }

        public async Task<IEnumerable<FileAttachment>> GetByEntityAsync(string entityType, int entityId)
        {
            return await _dbSet
                .Where(f => f.EntityType == entityType && f.EntityId == entityId)
                .OrderByDescending(f => f.UploadedAt)
                .ToListAsync();
        }

        public async Task<IEnumerable<FileAttachment>> GetByUploaderAsync(int userId)
        {
            return await _dbSet
                .Where(f => f.UploadedByUserId == userId)
                .OrderByDescending(f => f.UploadedAt)
                .ToListAsync();
        }

        public async Task<IEnumerable<FileAttachment>> GetByFileTypeAsync(string fileType)
        {
            return await _dbSet
                .Where(f => f.FileType == fileType)
                .OrderByDescending(f => f.UploadedAt)
                .ToListAsync();
        }
    }
}
