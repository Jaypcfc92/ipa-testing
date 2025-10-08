import React, { useState, useRef, useEffect } from 'react';
import {
  FaTelegram,
  FaFacebookMessenger,
  FaWhatsapp,
  FaFacebook,
  FaInstagram,
  FaYoutube,
  FaPinterest,
  FaSnapchatGhost,
  FaTwitter,
  FaTimes,
} from 'react-icons/fa';
import { SiGmail, SiTiktok } from 'react-icons/si';
import useDeviceDetection from '@/app/lib/hooks/useDeviceDetection';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoTitle: string;
  onSocialShare?: (socialNetwork: string) => void;
}

interface SocialNetwork {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
}

const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  videoTitle,
  onSocialShare,
}) => {
  const [showDisabledMessage, setShowDisabledMessage] = useState(false);
  const { isMobile } = useDeviceDetection();
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Función para verificar el estado del scroll
  const checkScrollState = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const { scrollLeft, scrollWidth, clientWidth } = container;

      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);

      // Calcular progreso del scroll
      // const maxScroll = scrollWidth - clientWidth;
      // const progress = maxScroll > 0 ? (scrollLeft / maxScroll) * 100 : 0;
    }
  };

  // Efecto para verificar el estado inicial del scroll
  useEffect(() => {
    if (isOpen) {
      // Verificar después de que el modal se haya renderizado
      setTimeout(checkScrollState, 100);
    }
  }, [isOpen]);

  // Función para manejar el scroll
  const handleScroll = () => {
    checkScrollState();
  };

  if (!isOpen) return null;

  const socialNetworks: SocialNetwork[] = [
    // Orden requerido: WhatsApp, Facebook, Messenger, Instagram, TikTok,
    // X, Youtube, Gmail, Telegram, Snapchat, Pinterest
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      color: 'bg-green-500',
      icon: <FaWhatsapp className='w-6 h-6 text-white' />,
    },
    {
      id: 'facebook',
      name: 'Facebook',
      color: 'bg-blue-600',
      icon: <FaFacebook className='w-6 h-6 text-white' />,
    },
    {
      id: 'messenger',
      name: 'Messenger',
      color: 'bg-blue-500',
      icon: <FaFacebookMessenger className='w-6 h-6 text-white' />,
    },
    {
      id: 'instagram',
      name: 'Instagram',
      color: 'bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500',
      icon: <FaInstagram className='w-6 h-6 text-white' />,
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      color: 'bg-black',
      icon: <SiTiktok className='w-6 h-6 text-white' />,
    },
    {
      id: 'x',
      name: 'X',
      color: 'bg-black',
      icon: <FaTwitter className='w-6 h-6 text-white' />,
    },
    {
      id: 'youtube',
      name: 'YouTube',
      color: 'bg-red-600',
      icon: <FaYoutube className='w-6 h-6 text-white' />,
    },
    {
      id: 'gmail',
      name: 'Gmail',
      color: 'bg-red-500',
      icon: <SiGmail className='w-6 h-6 text-white' />,
    },
    {
      id: 'telegram',
      name: 'Telegram',
      color: 'bg-blue-500',
      icon: <FaTelegram className='w-6 h-6 text-white' />,
    },
    {
      id: 'snapchat',
      name: 'Snapchat',
      color: 'bg-yellow-400',
      icon: <FaSnapchatGhost className='w-6 h-6 text-black' />,
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      color: 'bg-red-600',
      icon: <FaPinterest className='w-6 h-6 text-white' />,
    },
  ];

  const handleSocialClick = (socialNetworkId: string) => {
    // Llamar al callback para registrar el evento de compartir
    if (onSocialShare) {
      onSocialShare(socialNetworkId);
    }
    setShowDisabledMessage(true);
  };

  const handleCloseDisabledMessage = () => {
    setShowDisabledMessage(false);
  };

  return (
    <>
      {/* Main Modal Overlay */}
      {!showDisabledMessage && (
        <div
          className='fixed inset-0 bg-black/70 backdrop-blur-sm z-[9998] flex items-center justify-center p-4'
          onClick={onClose}
        >
          {/* Modal */}
          <div
            className='relative bg-youtube-dark border border-youtube-gray rounded-xl shadow-2xl max-w-md md:max-w-2xl md:max-h-[80vh] w-full'
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close (X) button */}
            <button
              onClick={onClose}
              aria-label='Cerrar'
              className='absolute top-2 right-2 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors z-[1]'
            >
              <FaTimes className='w-6 h-6' />
            </button>
            {/* Header */}
            <div className='p-6 border-b border-youtube-gray'>
              <h3 className='text-xl font-semibold text-white text-center'>
                Compartir Video
              </h3>
              <p className='text-sm text-youtube-light-gray text-center mt-1'>
                {videoTitle}
              </p>
            </div>

            {/* Social Networks - scroll horizontal en mobile, todo visible en desktop */}
            <div className='p-6'>
              {/* Texto indicativo para mobile */}
              {canScrollRight && (
                <div className='text-center mb-3'>
                  <p className='text-xs text-youtube-light-gray'>
                    Desliza para ver más redes sociales
                  </p>
                </div>
              )}

              <div className='relative'>
                {/* Indicador de scroll izquierdo */}
                {canScrollLeft && (
                  <div className='absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-gradient-to-r from-youtube-dark to-transparent w-8 h-full flex items-center justify-start pointer-events-none'>
                    <div className='w-2 h-2 bg-youtube-red rounded-full opacity-60'></div>
                  </div>
                )}

                {/* Indicador de scroll derecho */}
                {canScrollRight && isMobile && (
                  <div className='absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-gradient-to-l from-youtube-dark to-transparent w-8 h-full flex items-center justify-end pointer-events-none'>
                    <div className='w-2 h-2 bg-youtube-red rounded-full opacity-60'></div>
                  </div>
                )}

                <div
                  ref={scrollContainerRef}
                  className='flex items-stretch gap-4 overflow-x-auto lg:overflow-x-visible lg:flex-wrap lg:justify-center py-1 px-1 scrollbar-thin'
                  onScroll={handleScroll}
                  style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#ff0000 transparent',
                  }}
                >
                  {socialNetworks.map((network) => (
                    <button
                      key={network.id}
                      onClick={() => handleSocialClick(network.id)}
                      className='flex-none flex flex-col items-center space-y-2 p-3 rounded-lg hover:bg-youtube-gray transition-all duration-200 group'
                    >
                      <div
                        className={`w-12 h-12 rounded-full ${network.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200`}
                      >
                        {network.icon}
                      </div>
                      <span className='text-xs font-medium text-youtube-light-gray group-hover:text-white transition-colors text-center whitespace-nowrap'>
                        {network.name}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Barra de progreso del scroll */}
                {/* {canScrollRight && (
                  <div className='mt-3 flex justify-center'>
                    <div className='w-24 h-1 bg-youtube-gray rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-youtube-red rounded-full transition-all duration-300'
                        style={{
                          width: `${scrollProgress}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                )} */}
              </div>
            </div>

            {/* Footer */}
            {/* <div className='px-6 pb-6'>
              <button
                onClick={onClose}
                className='w-full py-3 px-4 bg-youtube-gray hover:bg-youtube-light-gray/20 text-white hover:text-white
                         border border-youtube-gray hover:border-youtube-red/50 rounded-lg
                         transition-all duration-200 font-medium'
              >
                Cancelar
              </button>
            </div> */}
          </div>
        </div>
      )}

      {/* Disabled Message Modal */}
      {showDisabledMessage && (
        <div
          className='fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4'
          onClick={handleCloseDisabledMessage}
        >
          <div
            className='bg-youtube-dark border border-youtube-gray rounded-xl shadow-2xl max-w-sm w-full'
            onClick={(e) => e.stopPropagation()}
          >
            <div className='p-6 text-center'>
              <div className='w-12 h-12 bg-youtube-red/20 rounded-full mx-auto mb-4 flex items-center justify-center'>
                <svg
                  className='w-6 h-6 text-youtube-red'
                  fill='none'
                  stroke='currentColor'
                  viewBox='0 0 24 24'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                    d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z'
                  />
                </svg>
              </div>
              <h3 className='text-lg font-semibold text-white mb-2'>
                Función Deshabilitada
              </h3>
              <p className='text-youtube-light-gray text-sm leading-relaxed'>
                La función de compartir está deshabilitada por el momento, pero
                estará disponible más adelante, una vez que la serie sea
                aprobada para distribución.
              </p>
              <button
                onClick={handleCloseDisabledMessage}
                className='mt-6 w-full py-2 px-4 bg-youtube-red hover:bg-youtube-red/80 text-white
                           rounded-lg transition-colors duration-200 font-medium'
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ShareModal;
