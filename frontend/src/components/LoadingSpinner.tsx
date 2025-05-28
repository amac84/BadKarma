import React from 'react';
import { Spinner } from '@fluentui/react-components';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="loading-container">
      <Spinner size="large" />
      <p>Loading Treewalk ❤️ Recognition...</p>
    </div>
  );
};

export default LoadingSpinner; 