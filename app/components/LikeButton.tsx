import React from 'react';
import { FaThumbsUp, FaRegThumbsUp } from 'react-icons/fa';

interface LikeButtonProps {
  isLiked: boolean;
  isLoading?: boolean;
  onClick: () => void;
  className?: string;
}

const LikeButton: React.FC<LikeButtonProps> = ({
  isLiked,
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
      title={isLiked ? 'Quitar me gusta' : 'Me gusta'}
    >
      {/* Ícono de pulgar arriba */}
      {isLiked ? (
        <FaThumbsUp className='w-5 h-5 md:w-5 md:h-5 transition-all duration-200 group-hover:scale-110' />
      ) : (
        <FaRegThumbsUp className='w-5 h-5 md:w-5 md:h-5 transition-all duration-200 group-hover:scale-110' />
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

export default LikeButton;
