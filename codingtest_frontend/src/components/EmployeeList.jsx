import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEmployees, deleteEmployee, setSearchQuery, resetEmployees } from '../slices/employeeSlice';
import { EmployeeFormModal } from '../modals/EmployeeFormModal';
import { useNavigate } from 'react-router-dom';
import { logout } from '../slices/authSlice';
import { ClipLoader } from "react-spinners";

export const EmployeeList = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const employees = useSelector((state) => state.employees.employees);
    const employeeStatus = useSelector((state) => state.employees.status);
    const error = useSelector((state) => state.employees.error);
    const pagination = useSelector((state) => state.employees.pagination);
    const searchQuery = useSelector((state) => state.employees.searchQuery);

    const [sortBy, setSortBy] = useState('id');
    const [sortOrder, setSortOrder] = useState('ASC');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [employeeToEdit, setEmployeeToEdit] = useState(null);

    // Effect to fetch employees whenever search, page, or itemsPerPage change
    useEffect(() => {
        console.log("EmployeeList: Fetching employees. Page:", currentPage, "Search:", searchQuery, "Items per page:", itemsPerPage);
        dispatch(fetchEmployees({
            search: searchQuery,
            page: currentPage,
            limit: itemsPerPage
        }));
    }, [dispatch, searchQuery, currentPage, itemsPerPage]);

    // Effect to reset current page to 1 when search query or items per page changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, itemsPerPage]);

    // Memoized sorting logic for the currently displayed employees (client-side sorting)
    const sortedEmployees = useMemo(() => {
        const sortableEmployees = [...employees];

        if (sortBy) {
            sortableEmployees.sort((a, b) => {
                let valA = a[sortBy];
                let valB = b[sortBy];

                if (typeof valA === 'string' && typeof valB === 'string') {
                    valA = valA.toLowerCase();
                    valB = valB.toLowerCase();
                }

                if (valA === null || valA === undefined) return sortOrder === 'ASC' ? 1 : -1;
                if (valB === null || valB === undefined) return sortOrder === 'ASC' ? -1 : 1;

                if (valA < valB) {
                    return sortOrder === 'ASC' ? -1 : 1;
                }
                if (valA > valB) {
                    return sortOrder === 'ASC' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableEmployees;
    }, [employees, sortBy, sortOrder]);

    const handleSearchChange = (e) => {
        dispatch(setSearchQuery(e.target.value));
    };

    const handleSortChange = (column) => {
        if (sortBy === column) {
            setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
        } else {
            setSortBy(column);
            setSortOrder('ASC');
        }
    };

    const handleDelete = async (id) => {
        console.log("handleDelete called for ID:", id);
        if (window.confirm('Are you sure you want to delete this employee?')) {
            const actionResult = await dispatch(deleteEmployee(id));
            console.log("deleteEmployee actionResult status:", actionResult.meta.requestStatus);
            if (actionResult.meta.requestStatus === 'fulfilled') {
                console.log("Delete fulfilled, explicitly re-fetching employees.");
                // Explicitly re-fetch the list after successful deletion
                dispatch(fetchEmployees({
                    page: currentPage,
                    limit: itemsPerPage,
                    search: searchQuery
                }));
            } else {
                console.error("Failed to delete employee from list:", actionResult.payload || actionResult.error.message);
                alert("Failed to delete employee. Please try again.");
            }
        }
    };

    const handleEdit = (employee) => {
        setEmployeeToEdit(employee);
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEmployeeToEdit(null);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEmployeeToEdit(null);
    };

    const handleRowClick = (employeeId) => {
        navigate(`/employees/${employeeId}`);
    };

    const handlePageChange = (newPage) => {
        if (newPage > 0 && newPage <= pagination.totalPages) {
            setCurrentPage(newPage);
        }
    };

    const handleItemsPerPageChange = (e) => {
        setItemsPerPage(Number(e.target.value));
    };

    const handleLogout = () => {
        dispatch(logout());
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">Employee List</h2>

            <div className="flex flex-col md:flex-row justify-between items-center mb-6 space-y-4 md:space-y-0 md:space-x-4">
                <div className="relative w-full md:w-1/3">
                    <input
                        type="text"
                        placeholder="Search all columns..."
                        value={searchQuery}
                        onChange={handleSearchChange}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full focus:ring-blue-500 focus:border-blue-500"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>
                <div className="flex space-x-3">
                    <button
                        onClick={handleLogout}
                        className="py-2 px-4 bg-red-600 text-white rounded-md shadow-lg hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-75"
                    >
                        Logout
                    </button>
                    <button
                        onClick={handleAdd}
                        className="py-2 px-4 bg-black text-white font-semibold rounded-md shadow-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-2 transition-colors duration-200"
                    >
                        Add Employee
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                    <thead>
                        <tr className="bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[60px]" onClick={() => handleSortChange('id')}>
                                ID {sortBy === 'id' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[120px]" onClick={() => handleSortChange('first_name')}>
                                First Name {sortBy === 'first_name' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[120px]" onClick={() => handleSortChange('last_name')}>
                                Last Name {sortBy === 'last_name' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[100px]" onClick={() => handleSortChange('division')}>
                                Division {sortBy === 'division' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[100px]" onClick={() => handleSortChange('class')}>
                                Class {sortBy === 'class' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 cursor-pointer min-w-[120px]" onClick={() => handleSortChange('birthday')}>
                                Birthday {sortBy === 'birthday' && (sortOrder === 'ASC' ? '▲' : '▼')}
                            </th>
                            <th className="py-3 px-6 border-b border-gray-200 text-center min-w-[150px]">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {/* Conditional rendering for loading, error, no data, or actual data */}
                        {(employeeStatus === 'loading' || (employeeStatus === 'idle' && employees.length === 0)) ? (
                            <tr>
                                <td colSpan="7" className="py-8 text-center">
                                    <ClipLoader
                                        color={"#3498db"}
                                        loading={true}
                                        size={35}
                                        aria-label="Loading Spinner"
                                        data-testid="loader"
                                    />
                                    <p className="text-blue-500 mt-2">Loading employees...</p>
                                </td>
                            </tr>
                        ) : employeeStatus === 'failed' ? (
                            <tr>
                                <td colSpan="7" className="py-8 text-center text-red-500">
                                    Error: {error}
                                </td>
                            </tr>
                        ) : sortedEmployees.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="py-8 text-center text-gray-600">
                                    No employees found.
                                </td>
                            </tr>
                        ) : (
                            sortedEmployees.map((employee) => (
                                <tr
                                    key={employee.id}
                                    className="hover:bg-gray-50 cursor-pointer"
                                    onClick={() => handleRowClick(employee.id)}
                                >
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.id}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.first_name}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.last_name}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.division}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.class}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-gray-900">{employee.birthday ? new Date(employee.birthday).toLocaleDateString() : 'N/A'}</td>
                                    <td className="py-3 px-6 border-b border-gray-200 text-center space-x-2" onClick={(e) => e.stopPropagation()}>
                                        <button
                                            onClick={() => handleEdit(employee)}
                                            className="py-1 px-3 bg-black text-white text-sm rounded-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-2"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDelete(employee.id)}
                                            className="py-1 px-3 bg-black text-white text-sm rounded-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-2"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Traditional Pagination Controls */}
            {pagination.totalItems > 0 && (
                <div className="flex flex-col md:flex-row justify-between items-center mt-6 space-y-4 md:space-y-0">
                    <div className="flex items-center space-x-2 text-gray-700 text-sm">
                        <span>Items per page:</span>
                        <select
                            value={itemsPerPage}
                            onChange={handleItemsPerPageChange}
                            className="p-1 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="5">5</option>
                            <option value="10">10</option>
                            <option value="20">20</option>
                            <option value="50">50</option>
                        </select>
                    </div>
                    <div className="flex items-center space-x-4">
                        <span className="text-gray-700 text-sm">
                            Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} items)
                        </span>
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="p-2 border border-gray-300 rounded-md bg-black text-white hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            &lt;
                        </button>
                        <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === pagination.totalPages}
                            className="p-2 border border-gray-300 rounded-md bg-black text-white hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            &gt;
                        </button>
                    </div>
                </div>
            )}

            <EmployeeFormModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                employee={employeeToEdit}
            />
        </div>
    );
};
