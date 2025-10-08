import React from 'react';
import { FaExpand, FaCompress } from 'react-icons/fa';

interface FullscreenButtonProps {
  isFullscreen: boolean;
  onClick: () => void;
  className?: string;
}

const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  isFullscreen,
  onClick,
  className = '',
}) => {
  const handleClick = () => {
    onClick();
  };

  return (
    <button
      onClick={handleClick}
      className={`
        group flex items-center justify-center
        w-6 h-6 md:w-8 md:h-8 rounded
        bg-black/50 hover:bg-black/70
        transition-all duration-200 ease-in-out
        ${className}
      `}
      title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
    >
      {isFullscreen ? (
        // Icono para salir de pantalla completa
        <FaCompress className='w-3 h-3 md:w-4 md:h-4 text-white' />
      ) : (
        // Icono para pantalla completa
        <FaExpand className='w-3 h-3 md:w-4 md:h-4 text-white' />
      )}
    </button>
  );
};

export default FullscreenButton;
