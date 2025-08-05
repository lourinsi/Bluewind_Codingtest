import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEmployeeById, clearCurrentEmployee, deleteEmployee, fetchEmployees } from '../slices/employeeSlice'; // Removed toggleRefreshTrigger import
import { useParams, useNavigate } from 'react-router-dom';
import { ClipLoader } from "react-spinners";
import { useModal } from '../context/ModalContext';

export const EmployeeDetails = () => {
    const { employeeId } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { openEmployeeModal } = useModal();

    // Select the employee from the dedicated currentEmployeeDetails state
    const employee = useSelector((state) => state.employees.currentEmployeeDetails);
    const employeeStatus = useSelector((state) => state.employees.status);
    const error = useSelector((state) => state.employees.error);

    // Select current pagination and search query from Redux for re-fetching the list
    const currentPagination = useSelector((state) => state.employees.pagination);
    const currentSearchQuery = useSelector((state) => state.employees.searchQuery);


    useEffect(() => {
        console.log(`EmployeeDetails useEffect: employeeId=${employeeId}, employeeStatus=${employeeStatus}, currentEmployeeDetails=${!!employee}`);

        if (employeeId) {
            dispatch(clearCurrentEmployee()); // Clear current employee details to show loading state immediately
            console.log(`EmployeeDetails: Dispatching fetchEmployeeById for ID: ${employeeId}`);
            dispatch(fetchEmployeeById(employeeId));
        }

        // Cleanup function: clear details when component unmounts or employeeId changes
        return () => {
            dispatch(clearCurrentEmployee());
        };
    }, [dispatch, employeeId]);

    const handleGoBack = () => {
        navigate('/'); // Navigate back to the main employee list dashboard
    };

    const handleEdit = () => {
        openEmployeeModal(employee); // Open the modal with the current employee's data
    };

    const handleDelete = async () => {
        if (window.confirm(`Are you sure you want to delete ${employee.first_name} ${employee.last_name}?`)) {
            const actionResult = await dispatch(deleteEmployee(employee.id));
            if (actionResult.meta.requestStatus === 'fulfilled') {
                // After successful deletion, explicitly re-fetch the employee list to update it
                // Pass current pagination and search parameters to maintain context
                dispatch(fetchEmployees({
                    page: currentPagination.currentPage,
                    limit: currentPagination.itemsPerPage,
                    search: currentSearchQuery
                }));
                navigate('/'); // Navigate back to the list after successful deletion
            } else {
                console.error("Failed to delete employee:", actionResult.payload || actionResult.error.message);
                alert("Failed to delete employee. Please try again."); // Using alert for simplicity here, consider a custom modal
            }
        }
    };

    // --- Refined Conditional Rendering Logic ---
    if (employeeStatus === 'loading' || (employeeStatus === 'idle' && employeeId && !employee)) {
        return (
            <div className="text-center py-8">
                <ClipLoader
                    color={"#3498db"}
                    loading={true}
                    size={50}
                    aria-label="Loading Spinner"
                    data-testid="loader"
                />
                <p className="text-blue-500 mt-4">Loading employee details...</p>
            </div>
        );
    }

    if (employeeStatus === 'failed') {
        return <p className="text-center text-red-500">Error: {error || 'Failed to load employee details.'}</p>;
    }

    if (employeeStatus === 'succeeded' && !employee) {
        return <p className="text-center text-gray-600">Employee details not found or unavailable.</p>;
    }

    if (!employee) {
        return <p className="text-center text-gray-600">Employee data could not be loaded.</p>;
    }

    return (
        <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <button
                    onClick={handleGoBack}
                    className="py-2 px-4 bg-gray-600 text-white rounded-md shadow-md hover:bg-gray-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                    Go back
                </button>
                <div className="flex space-x-3"> {/* Container for Edit and Delete buttons */}
                    <button
                        onClick={handleEdit}
                        className="py-2 px-4 bg-black text-white rounded-md shadow-md hover:bg-gray-900 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-2"
                    >
                        Edit
                    </button>
                    <button
                        onClick={handleDelete}
                        className="py-2 px-4 bg-red-600 text-white rounded-md shadow-md hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    >
                        Delete
                    </button>
                </div>
            </div>

            <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Employee Details</h2>


            {/* Conditional Photo Display for Employee ID 5 */}
            {employee.id === 5 && (
                <div className="flex justify-center mb-6">
                    <img
                        src="/rinsi.jpg"
                        alt="Employee Photo"
                        className="w-48 h-48 object-cover rounded-full shadow-lg border-4 border-blue-300"
                        onError={(e) => { e.target.onerror = null; e.target.src="https://placehold.co/192x192/cccccc/333333?text=No+Image"; }} // Fallback image
                    />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-lg">
                <div className="border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">ID</p>
                    <p className="text-gray-900 font-semibold">{employee.id}</p>
                </div>
                <div className="border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">First Name</p>
                    <p className="text-gray-900 font-semibold">{employee.first_name}</p>
                </div>
                <div className="border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">Last Name</p>
                    <p className="text-gray-900 font-semibold">{employee.last_name}</p>
                </div>
                <div className="border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">Division</p>
                    <p className="text-gray-900 font-semibold">{employee.division || 'N/A'}</p>
                </div>
                <div className="border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">Class</p>
                    <p className="text-gray-900 font-semibold">{employee.class || 'N/A'}</p>
                </div>
                <div className="md:col-span-2 border-b border-blue-200 pb-2">
                    <p className="text-gray-600 font-medium">Birthday</p>
                    <p className="text-gray-900 font-semibold">{employee.birthday ? new Date(employee.birthday).toLocaleDateString() : 'N/A'}</p>
                </div>
            </div>
        </div>
    );
};
