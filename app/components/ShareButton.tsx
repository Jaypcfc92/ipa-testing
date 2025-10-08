import React from 'react';
import { TbShare3 } from 'react-icons/tb';

interface ShareButtonProps {
  onClick: () => void;
  className?: string;
}

const ShareButton: React.FC<ShareButtonProps> = ({
  onClick,
  className = '',
}) => {
  return (
    <button
      onClick={onClick}
      className={`
        group flex items-center justify-center
        w-10 h-10 rounded-full
        bg-transparent text-white hover:bg-white/10
        transition-all duration-200 ease-in-out
        ${className}
      `}
      title='Compartir'
    >
      <TbShare3 className='w-5 h-5 md:w-6 md:h-6' />
    </button>
  );
};

export default ShareButton;
