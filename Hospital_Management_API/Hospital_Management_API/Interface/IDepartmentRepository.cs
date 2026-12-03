using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Department"/>.
    /// </summary>
    public interface IDepartmentRepository : IRepository<Department>
    {
        Task<Department?> GetByNameAsync(string departmentName);
        Task<Department?> GetWithDoctorsAsync(int departmentId);
        Task<Department?> GetWithRoomsAsync(int departmentId);
        Task<IEnumerable<Department>> GetActiveDepartmentsAsync();
    }
}
