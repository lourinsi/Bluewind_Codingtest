import React, { createContext, useContext } from 'react';

// Create the Modal Context
const ModalContext = createContext(null);

// Custom hook to use the Modal Context
export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

// Modal Provider component (will wrap components that need modal access)
export const ModalProvider = ({ children, openEmployeeModal }) => {
  return (
    <ModalContext.Provider value={{ openEmployeeModal }}>
      {children}
    </ModalContext.Provider>
  );
};
