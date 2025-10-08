import React, { useState, useRef } from 'react';
import ShareButton from './ShareButton';
import useDeviceDetection from '@/app/lib/hooks/useDeviceDetection';

interface ShareContainerProps {
  onShareClick: () => void;
  className?: string;
}

const ShareContainer: React.FC<ShareContainerProps> = ({
  onShareClick,
  className = '',
}) => {
  // const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const { isMobile, isDesktop } = useDeviceDetection();
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleShareClick = () => {
    // Limpiar timeout de hover si existe
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }

    // En mobile, mostrar opciones de compartir al hacer click
    if (isMobile) {
      setShowShareOptions(true);
      // Ocultar opciones después de 3 segundos en mobile
      setTimeout(() => {
        setShowShareOptions(false);
      }, 3000);
    }

    // En desktop, si no está hover, mostrar opciones temporalmente
    if (isDesktop && !showShareOptions) {
      setShowShareOptions(true);
      setTimeout(() => {
        if (!showShareOptions) {
          setShowShareOptions(false);
        }
      }, 2000);
    }
  };

  const handleShareMouseEnter = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDesktop) {
      // Limpiar timeout anterior si existe
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = null;
      }
      setShowShareOptions(true);
    }
  };

  const handleShareMouseLeave = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDesktop) {
      // Limpiar timeout anterior si existe
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
      // Agregar un delay para evitar parpadeo
      hoverTimeoutRef.current = setTimeout(() => {
        setShowShareOptions(false);
        hoverTimeoutRef.current = null;
      }, 500); // 500ms de delay
    }
  };

  const handleOpenModal = () => {
    onShareClick();
    // setIsShareModalOpen(true);
    setShowShareOptions(false);
  };

  // const handleCloseModal = () => {
  //   // setIsShareModalOpen(false);
  // };

  // Cleanup del timeout de hover al desmontar
  React.useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      {/* Contenedor principal con eventos de hover/click */}
      <div
        onClick={() => handleShareClick()}
        onMouseEnter={(e) => handleShareMouseEnter(e)}
        onMouseLeave={(e) => handleShareMouseLeave(e)}
        className='relative'
      >
        <ShareButton onClick={handleOpenModal} />
      </div>
    </div>
  );
};

export default ShareContainer;
