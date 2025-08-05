import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addNewEmployee, updateEmployee, fetchEmployees } from '../slices/employeeSlice';
import { fetchDivisions } from '../slices/divisionSlice';
import { fetchClasses } from '../slices/classSlice';
import { ClipLoader } from "react-spinners";

// EmployeeFormModal component for adding and editing employees
// It receives 'isOpen', 'onClose', and 'employee' (for editing) props
export const EmployeeFormModal = ({ isOpen, onClose, employee }) => {
    const dispatch = useDispatch();
    const employeeStatus = useSelector((state) => state.employees.status);
    const divisions = useSelector((state) => state.divisions.divisions);
    const classes = useSelector((state) => state.classes.classes);

    // Get current pagination and search query from Redux to re-fetch correctly
    const currentPagination = useSelector((state) => state.employees.pagination);
    const currentSearchQuery = useSelector((state) => state.employees.searchQuery);

    // State for form fields, initialized with employee data if in edit mode
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [division, setDivision] = useState('');
    const [employeeClass, setEmployeeClass] = useState('');
    const [birthday, setBirthday] = useState('');

    // Get today's date in YYYY-MM-DD format for the max attribute
    const getTodayDate = () => {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const todayDate = getTodayDate();

    // Derived state to check if the form is valid (required fields filled)
    const isFormValid = firstName.trim() !== '' &&
                        lastName.trim() !== '' &&
                        division.trim() !== '' &&
                        employeeClass.trim() !== '' &&
                        birthday.trim() !== '';

    // Effect to populate form fields when an employee object is passed (edit mode)
    // or clear them when the modal opens for adding a new employee
    useEffect(() => {
        if (employee) {
            setFirstName(employee.first_name || '');
            setLastName(employee.last_name || '');
            setDivision(employee.division || '');
            setEmployeeClass(employee.class || '');
            setBirthday(employee.birthday ? new Date(employee.birthday).toISOString().split('T')[0] : '');
        } else {
            setFirstName('');
            setLastName('');
            setDivision('');
            setEmployeeClass('');
            setBirthday('');
        }
    }, [employee, isOpen]);

    // Effect to fetch divisions and classes when the modal opens
    useEffect(() => {
        if (isOpen) {
            dispatch(fetchDivisions());
            dispatch(fetchClasses());
        }
    }, [isOpen, dispatch]);


    // Handle form submission (add new or update existing)
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!isFormValid) {
            return;
        }

        const employeeData = {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            division: division.trim() || null,
            class: employeeClass.trim() || null,
            birthday: birthday || null
        };

        console.log("Submitting form. Employee Status:", employeeStatus);
        let actionResult;
        if (employee) {
            actionResult = await dispatch(updateEmployee({ id: employee.id, employeeData }));
        } else {
            actionResult = await dispatch(addNewEmployee(employeeData));
        }
        console.log("Submission complete. Action result status:", actionResult.meta.requestStatus);

        if (actionResult.meta.requestStatus === 'fulfilled') {
            // Explicitly re-fetch the employee list after successful add/update
            dispatch(fetchEmployees({
                page: currentPagination.currentPage,
                limit: currentPagination.itemsPerPage,
                search: currentSearchQuery
            }));
            onClose();
        }
    };

    if (!isOpen) return null;

    const isSubmitting = employeeStatus === 'loading';
    console.log("EmployeeFormModal render: isSubmitting =", isSubmitting);

    return (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}>
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 text-2xl font-bold"
                >
                    &times;
                </button>

                <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                    {employee ? 'Edit Employee' : 'Add New Employee'}
                </h2>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                        <input
                            type="text"
                            id="firstName"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                        <input
                            type="text"
                            id="lastName"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="division" className="block text-sm font-medium text-gray-700 mb-1">Division</label>
                        <select
                            id="division"
                            value={division}
                            onChange={(e) => setDivision(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            required
                        >
                            <option value="">Select Division</option>
                            {divisions.map((div) => (
                                <option key={div} value={div}>{div}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="employeeClass" className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                        <select
                            id="employeeClass"
                            value={employeeClass}
                            onChange={(e) => setEmployeeClass(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            required
                        >
                            <option value="">Select Class</option>
                            {classes.map((cls) => (
                                <option key={cls} value={cls}>{cls}</option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label htmlFor="birthday" className="block text-sm font-medium text-gray-700 mb-1">Birthday</label>
                        <input
                            type="date"
                            id="birthday"
                            value={birthday}
                            onChange={(e) => setBirthday(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            required
                            max={todayDate}
                        />
                    </div>

                    <div className="md:col-span-2 flex justify-end space-x-3 mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="py-2 px-5 bg-gray-300 text-gray-800 font-semibold rounded-md shadow-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors duration-200"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={`py-2 px-5 text-white font-semibold rounded-md shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200 ${
                                isFormValid && !isSubmitting ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500' : 'bg-gray-400 cursor-not-allowed'
                            } flex items-center justify-center min-w-[120px]`}
                            disabled={!isFormValid || isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <ClipLoader color={"#ffffff"} loading={true} size={20} />
                                    <span className="ml-2">{employee ? 'Saving...' : 'Adding...'}</span>
                                </>
                            ) : (
                                employee ? 'Save Changes' : 'Add Employee'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
