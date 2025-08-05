import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { EmployeeFormModal } from '../modals/EmployeeFormModal';
import { ModalProvider } from '../context/ModalContext'; // Import ModalProvider

export const DashboardLayout = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState(null);

  // Function to open the modal, optionally with an employee to edit
  const openEmployeeModal = (employee = null) => {
    setEmployeeToEdit(employee);
    setIsModalOpen(true);
  };

  // Function to close the modal
  const closeEmployeeModal = () => {
    setIsModalOpen(false);
    setEmployeeToEdit(null); // Clear employeeToEdit when closing
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 font-sans antialiased">
      {/*
        FIX: Pass openEmployeeModal as a direct prop to ModalProvider.
        The ModalProvider component itself takes this prop and then
        provides it to the context via its internal <ModalContext.Provider value={{ openEmployeeModal }}>.
      */}
      <ModalProvider openEmployeeModal={openEmployeeModal}>
        {/* Main content container - Outlet renders nested routes here */}
        <div className="w-full px-4 sm:px-6 lg:px-8 py-6 bg-white rounded-xl shadow-2xl mt-4">
          <Outlet /> {/* This is where EmployeeList or EmployeeDetails will be rendered */}
        </div>
      </ModalProvider>

      {/* EmployeeFormModal is rendered here, controlled by DashboardLayout's state */}
      <EmployeeFormModal
        isOpen={isModalOpen}
        onClose={closeEmployeeModal}
        employee={employeeToEdit}
      />
    </div>
  );
};
