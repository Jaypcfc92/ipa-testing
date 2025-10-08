import React from 'react';
import { FaThumbsDown, FaRegThumbsDown } from 'react-icons/fa';

interface DislikeButtonProps {
  isDisliked: boolean;
  isLoading?: boolean;
  onClick: () => void;
  className?: string;
}

const DislikeButton: React.FC<DislikeButtonProps> = ({
  isDisliked,
  isLoading = false,
  onClick,
  className = '',
}) => {
  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      className={`
        group relative flex items-center justify-center
        w-10 h-10 rounded-full
        transition-all duration-200 ease-in-out
        disabled:opacity-50 disabled:cursor-not-allowed
        bg-transparent text-white hover:bg-white/10
        ${className}
      `}
      title={isDisliked ? 'Quitar no me gusta' : 'No me gusta'}
    >
      {/* Ícono de pulgar abajo */}
      {isDisliked ? (
        <FaThumbsDown className='w-5 h-5 md:w-5 md:h-5 transition-all duration-200 group-hover:scale-110' />
      ) : (
        <FaRegThumbsDown className='w-5 h-5 md:w-5 md:h-5 transition-all duration-200 group-hover:scale-110' />
      )}

      {/* Indicador de carga */}
      {isLoading && (
        <div className='absolute inset-0 flex items-center justify-center'>
          <div className='w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
        </div>
      )}
    </button>
  );
};

export default DislikeButton;
