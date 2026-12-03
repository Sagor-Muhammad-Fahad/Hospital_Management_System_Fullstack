using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class DepartmentRepository : Repository<Department>, IDepartmentRepository
    {
        public DepartmentRepository(ApplicationDbContext context) : base(context) { }

        public async Task<Department?> GetByNameAsync(string departmentName)
        {
            return await _dbSet.FirstOrDefaultAsync(d => d.DepartmentName == departmentName);
        }

        public async Task<Department?> GetWithDoctorsAsync(int departmentId)
        {
            return await _dbSet
                .Include(d => d.Doctors)
                .Include(d => d.HeadDoctor)
                .FirstOrDefaultAsync(d => d.DepartmentId == departmentId);
        }

        public async Task<Department?> GetWithRoomsAsync(int departmentId)
        {
            return await _dbSet
                .Include(d => d.Rooms)
                .FirstOrDefaultAsync(d => d.DepartmentId == departmentId);
        }

        public async Task<IEnumerable<Department>> GetActiveDepartmentsAsync()
        {
            return await _dbSet
                .Where(d => d.IsActive)
                .OrderBy(d => d.DepartmentName)
                .ToListAsync();
        }
    }
}
