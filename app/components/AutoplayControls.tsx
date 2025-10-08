import React from 'react';
import { FaChevronLeft, FaRedo, FaChevronRight } from 'react-icons/fa';

interface AutoplayControlsProps {
  isVisible: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onRepeat: () => void;
  onNext: () => void;
}

const AutoplayControls: React.FC<AutoplayControlsProps> = ({
  isVisible,
  hasPrevious,
  hasNext,
  onPrevious,
  onRepeat,
  onNext,
}) => {
  if (!isVisible) return null;

  return (
    <div className='absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-40'>
      <div className='flex items-center space-x-6 md:space-x-8'>
        {/* Botón Anterior */}
        {hasPrevious && (
          <div className='flex flex-col items-center space-y-3'>
            <button
              onClick={onPrevious}
              className='w-16 h-16 md:w-20 md:h-20 rounded-full bg-gray-600 hover:bg-gray-700 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
            >
              <FaChevronLeft className='w-6 h-6 md:w-8 md:h-8 text-white' />
            </button>
            <span className='text-xs md:text-sm text-gray-300 text-center font-medium max-w-20'>
              Anterior
            </span>
          </div>
        )}

        {/* Botón Repetir */}
        <div className='flex flex-col items-center space-y-3'>
          <button
            onClick={onRepeat}
            className='w-16 h-16 md:w-20 md:h-20 rounded-full bg-gray-600 hover:bg-gray-700 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
          >
            <FaRedo className='w-6 h-6 md:w-8 md:h-8 text-white' />
          </button>
          <span className='text-xs md:text-sm text-gray-300 text-center font-medium max-w-20'>
            Repetir
          </span>
        </div>

        {/* Botón Siguiente */}
        {hasNext && (
          <div className='flex flex-col items-center space-y-3'>
            <button
              onClick={onNext}
              className='w-16 h-16 md:w-20 md:h-20 rounded-full bg-gray-600 hover:bg-gray-700 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
            >
              <FaChevronRight className='w-6 h-6 md:w-8 md:h-8 text-white' />
            </button>
            <span className='text-xs md:text-sm text-gray-300 text-center font-medium max-w-20'>
              Siguiente
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default AutoplayControls;
