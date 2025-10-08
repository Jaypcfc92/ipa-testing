import React, { useState, useRef } from 'react';
import { Source } from '@/app/lib/constants';
import VideoPlayer, { VideoPlayerRef } from './VideoPlayer';
import VideoControls from './VideoControls';
import VideoCenterControls from './VideoCenterControls';
import ShareModal from './ShareModal';
import useDeviceDetection from '@/app/lib/hooks/useDeviceDetection';
import useVideoLikes from '@/app/lib/hooks/useVideoLikes';
import useVideoEvents from '@/app/lib/hooks/useVideoEvents';
import FullscreenButton from './FullscreenButton';
import SeriesEndScreen from './SeriesEndScreen';
import AutoplayCountdown from './AutoplayCountdown';
import VideoActionButtons from './VideoActionButtons';

interface VideoPlayerContainerProps {
  video: Source | null;
  userId: string;
  isLoading?: boolean;
  videos?: Source[];
  onVideoChange?: (videoId: string) => void;
}

const VideoPlayerContainer: React.FC<VideoPlayerContainerProps> = ({
  video,
  userId,
  isLoading = false,
  videos = [],
  onVideoChange,
}) => {
  const [showCenterControls, setShowCenterControls] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const videoPlayerRef = useRef<VideoPlayerRef>(null);
  const { isMobile, isIOS, isSafari } = useDeviceDetection();

  // Hooks para eventos de video y likes
  const videoEvents = useVideoEvents({
    url: window.location.href,
    userId,
    group: video?.group || '',
  });

  const {
    // likeStatus,
    isLoading: isLikesLoading,
    handleLike,
    handleDislike,
    isLiked,
    isDisliked,
  } = useVideoLikes({
    userId,
    videoId: video?.identifier || '',
    onLikeEvent: (action, isNewInteraction) => {
      if (isNewInteraction) {
        let duration = 0;
        let currentTime = 0;

        // Si el video ha terminado, usar los valores finales almacenados
        if (isEnded && finalDuration > 0) {
          duration = finalDuration;
          currentTime = finalCurrentTime;
        } else if (videoPlayerRef.current) {
          // Si el video está en reproducción, obtener valores actuales
          duration = videoPlayerRef.current.getDuration();
          currentTime = videoPlayerRef.current.getCurrentTime();
        }

        // Solo enviar evento si tenemos valores válidos
        if (duration > 0) {
          if (action === 'like') {
            videoEvents.handleLike(duration, currentTime);
          } else {
            videoEvents.handleDislike(duration, currentTime);
          }
        }
      }
    },
  });

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showSeriesEndScreen, setShowSeriesEndScreen] = useState(false);
  const [showAutoplayCountdown, setShowAutoplayCountdown] = useState(false);
  // const [showAutoplayControls, setShowAutoplayControls] = useState(false);
  const [controlsPersistent, setControlsPersistent] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isVolumeInteracting, setIsVolumeInteracting] = useState(false);

  // Estados para almacenar duración y tiempo cuando el video termina
  const [finalDuration, setFinalDuration] = useState(0);
  const [finalCurrentTime, setFinalCurrentTime] = useState(0);

  const hideControlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const desktopHoverHideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMouseInsideRef = useRef(false);
  const lastMouseMoveTimeRef = useRef<number>(0);
  const isTransitioningFullscreenRef = useRef(false);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const keyboardActiveRef = useRef(true);

  // Estados para manejar viewport en Safari iOS
  const [viewportHeight, setViewportHeight] = useState(0);
  const [safariBottomPadding, setSafariBottomPadding] = useState(0);

  // Refs para valores que necesitan estar actualizados en callbacks
  const isFullscreenRef = useRef(isFullscreen);
  const viewportHeightRef = useRef(viewportHeight);
  const safariBottomPaddingRef = useRef(safariBottomPadding);

  // Mantener refs actualizados
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!keyboardActiveRef.current) return;
      // Evitar interferir con inputs/textareas o elementos editables
      const target = e.target as HTMLElement;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        (target && (target as HTMLElement).isContentEditable)
      ) {
        return;
      }

      // No actuar si hay overlays críticos abiertos
      if (isShareModalOpen || showSeriesEndScreen) return;

      const videoEl = videoPlayerRef.current?.getVideoElement();
      if (!videoEl) return;

      // Manejo de teclas
      switch (e.key) {
        case ' ': // Space
        case 'Spacebar': {
          e.preventDefault();
          handlePlayPause();
          break;
        }
        case 'ArrowRight': {
          e.preventDefault();
          const newTime = Math.min(
            (videoPlayerRef.current?.getCurrentTime() || 0) + 5,
            videoPlayerRef.current?.getDuration() || Infinity
          );
          videoPlayerRef.current?.seekTo(newTime);
          setCurrentTime(newTime);
          showControlsWithTimeout();
          break;
        }
        case 'ArrowLeft': {
          e.preventDefault();
          const newTime = Math.max(
            (videoPlayerRef.current?.getCurrentTime() || 0) - 5,
            0
          );
          videoPlayerRef.current?.seekTo(newTime);
          setCurrentTime(newTime);
          showControlsWithTimeout();
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const el = videoEl;
          const newVol = Math.min(1, (el.volume || 0) + 0.05);
          el.volume = newVol;
          if (newVol > 0 && el.muted) el.muted = false;
          setVolume(el.volume);
          setIsMuted(el.muted || el.volume === 0);
          showControlsWithTimeout();
          break;
        }
        case 'ArrowDown': {
          e.preventDefault();
          const el = videoEl;
          const newVol = Math.max(0, (el.volume || 0) - 0.05);
          el.volume = newVol;
          if (newVol === 0 && !el.muted) el.muted = true;
          setVolume(el.volume);
          setIsMuted(el.muted || el.volume === 0);
          showControlsWithTimeout();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isShareModalOpen, showSeriesEndScreen]);

  React.useEffect(() => {
    viewportHeightRef.current = viewportHeight;
  }, [viewportHeight]);

  React.useEffect(() => {
    safariBottomPaddingRef.current = safariBottomPadding;
  }, [safariBottomPadding]);

  // Función para reaplicar fullscreen simulado con nuevas dimensiones
  const reapplySimulatedFullscreen = React.useCallback(
    (newViewportHeight: number, newBottomPadding: number) => {
      if (
        isFullscreenRef.current &&
        isIOS &&
        isSafari &&
        videoContainerRef.current
      ) {
        const newTargetHeight =
          newViewportHeight > 0 ? `${newViewportHeight}px` : '100vh';

        // Aplicar nuevas dimensiones
        videoContainerRef.current.style.height = newTargetHeight;

        // Actualizar padding
        if (newBottomPadding > 0) {
          videoContainerRef.current.style.paddingBottom = `${newBottomPadding}px`;
          videoContainerRef.current.style.boxSizing = 'border-box';
        } else {
          videoContainerRef.current.style.paddingBottom = '';
        }
      }
    },
    [isIOS, isSafari]
  );

  // Versión mejorada de updateViewportInfo que puede llamar callback
  const updateViewportInfoWithCallback = React.useCallback(
    (callback?: (height: number, padding: number) => void) => {
      if (isIOS && isSafari) {
        const windowHeight = window.innerHeight;
        const visualViewportHeight =
          window.visualViewport?.height || windowHeight;
        const screenHeight = window.screen.height;

        let bottomPadding = 0;

        const isPortraitMode = window.innerWidth < window.innerHeight;

        if (isPortraitMode) {
          const heightDifference = windowHeight - visualViewportHeight;

          if (heightDifference > 20) {
            bottomPadding = Math.min(heightDifference + 20, 100);
          } else {
            const userAgent = navigator.userAgent;
            if (userAgent.includes('iPhone')) {
              if (screenHeight >= 812) {
                bottomPadding = 88;
              } else {
                bottomPadding = 64;
              }
            } else if (userAgent.includes('iPad')) {
              bottomPadding = 44;
            } else {
              bottomPadding = 64;
            }
          }
        } else {
          // En landscape, generalmente no necesitamos tanto padding
          // pero mantenemos un mínimo para el home indicator en iPhones nuevos
          const userAgent = navigator.userAgent;
          if (userAgent.includes('iPhone') && screenHeight >= 812) {
            bottomPadding = 20; // Solo home indicator en landscape
          } else {
            bottomPadding = 0;
          }
        }

        setViewportHeight(visualViewportHeight);
        setSafariBottomPadding(bottomPadding);

        // Llamar callback si se proporcionó
        if (callback) {
          callback(visualViewportHeight, bottomPadding);
        }
      } else {
        const height = window.innerHeight;
        setViewportHeight(height);
        setSafariBottomPadding(0);

        if (callback) {
          callback(height, 0);
        }
      }
    },
    [isIOS, isSafari]
  );

  // ----------------- Safari iOS Viewport Management -----------------
  React.useEffect(() => {
    const updateViewportInfo = () => {
      if (isIOS && isSafari) {
        // Obtener dimensiones reales del viewport
        const windowHeight = window.innerHeight;
        const visualViewportHeight =
          window.visualViewport?.height || windowHeight;
        const screenHeight = window.screen.height;

        // Calcular padding necesario para evitar la barra de navegación
        // En Safari iOS, la barra de navegación puede ocupar entre 44-88px dependiendo del modelo
        let bottomPadding = 0;

        // Detectar si estamos en modo retrato y hay diferencia significativa
        const isPortraitMode = window.innerWidth < window.innerHeight;
        if (isPortraitMode) {
          // En retrato, Safari muestra la barra de navegación inferior
          // Usar visualViewport si está disponible para detectar el espacio real
          const heightDifference = windowHeight - visualViewportHeight;

          // Si hay diferencia, significa que hay elementos de UI ocupando espacio
          if (heightDifference > 20) {
            bottomPadding = Math.min(heightDifference + 20, 100); // Max 100px de padding
          } else {
            // Fallback: usar padding fijo basado en el modelo de iPhone
            const userAgent = navigator.userAgent;
            if (userAgent.includes('iPhone')) {
              // iPhone con notch o Dynamic Island necesitan más padding
              if (screenHeight >= 812) {
                // iPhone X y posteriores
                bottomPadding = 88; // Home indicator + navigation bar
              } else {
                bottomPadding = 64; // iPhones más antiguos
              }
            } else if (userAgent.includes('iPad')) {
              bottomPadding = 44; // iPad tiene menos padding
            } else {
              bottomPadding = 64; // Default para iOS
            }
          }
        }

        setViewportHeight(visualViewportHeight);
        setSafariBottomPadding(bottomPadding);
      } else {
        setViewportHeight(window.innerHeight);
        setSafariBottomPadding(0);
      }
    };

    // Configurar información inicial
    updateViewportInfo();

    // Función mejorada de resize que también puede reaplicar fullscreen si es necesario
    const handleResize = () => {
      updateViewportInfo();

      // Si estamos en fullscreen simulado, también reaplicar con las nuevas dimensiones
      setTimeout(() => {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      }, 50);
    };

    // Escuchar cambios en el viewport
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', updateViewportInfo);

    // Visual Viewport API para Safari iOS
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
    }

    // Timeout adicional para orientationchange (Safari puede tardar en actualizar)
    const handleOrientationChange = () => {
      // Intentar actualización inmediata (puede que funcione en algunos casos)
      try {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      } catch (error) {
        // Ignorar errores de actualización inmediata
      }

      // Actualizar con diferentes delays para cubrir todos los casos
      setTimeout(() => {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      }, 50);

      setTimeout(() => {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      }, 150);

      setTimeout(() => {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      }, 300);

      setTimeout(() => {
        updateViewportInfoWithCallback(reapplySimulatedFullscreen);
      }, 600);
    };

    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', updateViewportInfo);
      window.removeEventListener('orientationchange', handleOrientationChange);

      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
      }
    };
  }, [isIOS, isSafari]);

  // ----------------- Fullscreen -----------------
  const handleFullscreenToggle = async () => {
    try {
      // Marcar que estamos en transición de fullscreen y ocultar controles inmediatamente
      isTransitioningFullscreenRef.current = true;
      setShowCenterControls(false);

      // Limpiar cualquier timeout pendiente
      if (desktopHoverHideTimeoutRef.current) {
        clearTimeout(desktopHoverHideTimeoutRef.current);
        desktopHoverHideTimeoutRef.current = null;
      }

      if (!isFullscreen) {
        let fullscreenSuccess = false;

        // En iOS (cualquier navegador), intentar fullscreen en el elemento video primero
        if (isIOS && videoPlayerRef.current) {
          const videoElement = videoPlayerRef.current.getVideoElement();
          if (videoElement) {
            // Intentar webkitEnterFullscreen (específico para video en iOS)
            if ('webkitEnterFullscreen' in videoElement) {
              try {
                await (
                  videoElement as HTMLVideoElement & {
                    webkitEnterFullscreen: () => Promise<void>;
                  }
                ).webkitEnterFullscreen();
                fullscreenSuccess = true;
              } catch (error) {
                // Continuar con otros métodos
              }
            }

            // Intentar requestFullscreen en el video
            if (!fullscreenSuccess && videoElement.requestFullscreen) {
              try {
                await videoElement.requestFullscreen();
                fullscreenSuccess = true;
              } catch (error) {
                // Continuar con otros métodos
              }
            }

            // Intentar webkitRequestFullscreen en el video
            if (
              !fullscreenSuccess &&
              'webkitRequestFullscreen' in videoElement
            ) {
              try {
                await (
                  videoElement as HTMLVideoElement & {
                    webkitRequestFullscreen: () => Promise<void>;
                  }
                ).webkitRequestFullscreen();
                fullscreenSuccess = true;
              } catch (error) {
                // Continuar con otros métodos
              }
            }
          }
        }

        // Para iOS que NO sea Safari (Chrome, Firefox, etc.) o si iOS Safari falló, intentar en el contenedor
        if (!fullscreenSuccess && videoContainerRef.current) {
          const element = videoContainerRef.current;

          // Intentar requestFullscreen estándar
          if (element.requestFullscreen) {
            try {
              await element.requestFullscreen();
              fullscreenSuccess = true;
            } catch (error) {
              // Continuar con el siguiente método
            }
          }

          // Intentar webkit (Safari)
          if (!fullscreenSuccess && 'webkitRequestFullscreen' in element) {
            try {
              await (
                element as HTMLElement & {
                  webkitRequestFullscreen: () => Promise<void>;
                }
              ).webkitRequestFullscreen();
              fullscreenSuccess = true;
            } catch (error) {
              // Continuar con el siguiente método
            }
          }

          // Intentar MS (Edge legacy)
          if (!fullscreenSuccess && 'msRequestFullscreen' in element) {
            try {
              await (
                element as HTMLElement & {
                  msRequestFullscreen: () => Promise<void>;
                }
              ).msRequestFullscreen();
              fullscreenSuccess = true;
            } catch (error) {
              // Continuar con fallback
            }
          }
        }

        // Fallback: Simular fullscreen con CSS solo si todos los métodos fallan
        if (!fullscreenSuccess) {
          setIsFullscreen(true);
          if (videoContainerRef.current) {
            const targetHeight =
              viewportHeight > 0 ? `${viewportHeight}px` : '100vh';

            videoContainerRef.current.style.position = 'fixed';
            videoContainerRef.current.style.top = '0';
            videoContainerRef.current.style.left = '0';
            videoContainerRef.current.style.width = '100vw';
            videoContainerRef.current.style.height = targetHeight;
            videoContainerRef.current.style.zIndex = '9999';
            videoContainerRef.current.style.backgroundColor = 'black';

            // Agregar padding bottom para iOS Safari si es necesario
            if (isIOS && isSafari && safariBottomPadding > 0) {
              videoContainerRef.current.style.paddingBottom = `${safariBottomPadding}px`;
              videoContainerRef.current.style.boxSizing = 'border-box';
            }

            document.body.style.overflow = 'hidden';
          }
        }
      } else {
        // Verificar si estamos usando fullscreen simulado (CSS)
        const isSimulatedFullscreen =
          videoContainerRef.current &&
          videoContainerRef.current.style.position === 'fixed';

        if (isSimulatedFullscreen) {
          // Restaurar estilos normales del fullscreen simulado
          if (videoContainerRef.current) {
            videoContainerRef.current.style.position = '';
            videoContainerRef.current.style.top = '';
            videoContainerRef.current.style.left = '';
            videoContainerRef.current.style.width = '';
            videoContainerRef.current.style.height = '';
            videoContainerRef.current.style.zIndex = '';
            videoContainerRef.current.style.backgroundColor = '';
            videoContainerRef.current.style.paddingBottom = '';
            videoContainerRef.current.style.boxSizing = '';
            document.body.style.overflow = '';
            setIsFullscreen(false);
          }
        } else {
          // Salir de fullscreen nativo - intentar todos los métodos disponibles
          let exitSuccess = false;

          // En iOS (cualquier navegador), intentar salir del fullscreen del video primero
          if (isIOS && videoPlayerRef.current) {
            const videoElement = videoPlayerRef.current.getVideoElement();
            if (videoElement && 'webkitExitFullscreen' in videoElement) {
              try {
                await (
                  videoElement as HTMLVideoElement & {
                    webkitExitFullscreen: () => Promise<void>;
                  }
                ).webkitExitFullscreen();
                exitSuccess = true;
              } catch (error) {
                // Continuar con otros métodos
              }
            }
          }

          // Intentar métodos estándar de document
          if (!exitSuccess && document.exitFullscreen) {
            try {
              await document.exitFullscreen();
              exitSuccess = true;
            } catch (error) {
              // Continuar con el siguiente método
            }
          }

          if (!exitSuccess && 'webkitExitFullscreen' in document) {
            try {
              await (
                document as Document & {
                  webkitExitFullscreen: () => Promise<void>;
                }
              ).webkitExitFullscreen();
              exitSuccess = true;
            } catch (error) {
              // Continuar con el siguiente método
            }
          }

          if (!exitSuccess && 'msExitFullscreen' in document) {
            try {
              await (
                document as Document & { msExitFullscreen: () => Promise<void> }
              ).msExitFullscreen();
              exitSuccess = true;
            } catch (error) {
              // Si todos los métodos fallan, forzar salida manual
              setIsFullscreen(false);
            }
          }

          // Si no hay métodos disponibles, forzar salida manual
          if (
            !exitSuccess &&
            !document.exitFullscreen &&
            !('webkitExitFullscreen' in document) &&
            !('msExitFullscreen' in document)
          ) {
            setIsFullscreen(false);
          }
        }
      }

      // Resetear la bandera después de un delay para evitar eventos espurios
      setTimeout(() => {
        isTransitioningFullscreenRef.current = false;
      }, 800);
    } catch (error) {
      isTransitioningFullscreenRef.current = false;
    }
  };

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        ('webkitFullscreenElement' in document
          ? (document as Document & { webkitFullscreenElement: Element | null })
              .webkitFullscreenElement
          : null) ||
        ('msFullscreenElement' in document
          ? (document as Document & { msFullscreenElement: Element | null })
              .msFullscreenElement
          : null)
      );

      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange
      );
      document.removeEventListener(
        'msfullscreenchange',
        handleFullscreenChange
      );

      if (hideControlsTimeoutRef.current)
        clearTimeout(hideControlsTimeoutRef.current);
      if (desktopHoverHideTimeoutRef.current)
        clearTimeout(desktopHoverHideTimeoutRef.current);
    };
  }, []);

  // ----------------- Mostrar controles solo al hacer click -----------------
  const showControlsWithTimeout = () => {
    // Mostrar controles
    setShowCenterControls(true);

    // Limpiar timeout anterior si existe
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }

    // Solo ocultar controles después de 3 segundos si no están en modo persistente Y no se está interactuando con el volumen
    if (!controlsPersistent && !isVolumeInteracting) {
      hideControlsTimeoutRef.current = setTimeout(() => {
        // Verificar nuevamente antes de ocultar por si el usuario comenzó a interactuar con el volumen
        if (!isVolumeInteracting) {
          setShowCenterControls(false);
        }
        hideControlsTimeoutRef.current = null;
      }, 3000);
    }
  };

  // ----------------- Hover en desktop: mostrar y ocultar tras delay -----------------
  const handleDesktopMouseMove = () => {
    if (isMobile) return;

    // Ignorar eventos durante la transición de fullscreen
    if (isTransitioningFullscreenRef.current) return;

    const now = Date.now();
    if (now - lastMouseMoveTimeRef.current < 100) return;

    isMouseInsideRef.current = true;
    lastMouseMoveTimeRef.current = now;

    setShowCenterControls(true);

    if (desktopHoverHideTimeoutRef.current) {
      clearTimeout(desktopHoverHideTimeoutRef.current);
    }

    desktopHoverHideTimeoutRef.current = setTimeout(() => {
      if (isMouseInsideRef.current && !controlsPersistent) {
        setShowCenterControls(false);
      }
      desktopHoverHideTimeoutRef.current = null;
    }, 3000);
  };

  const handleDesktopMouseEnter = () => {
    if (isMobile) return;
    isMouseInsideRef.current = true;
  };

  const handleDesktopMouseLeave = () => {
    if (isMobile) return;
    isMouseInsideRef.current = false;
    if (desktopHoverHideTimeoutRef.current) {
      clearTimeout(desktopHoverHideTimeoutRef.current);
      desktopHoverHideTimeoutRef.current = null;
    }
    setShowCenterControls(false);
  };

  // ----------------- Eventos del video -----------------
  React.useEffect(() => {
    const setupEventListeners = () => {
      const videoElement = videoPlayerRef.current;
      if (videoElement) {
        const videoEl = videoElement.getVideoElement();
        if (videoEl) {
          // Sincronizar estado inicial de volumen/mute con el elemento de video
          setVolume(isFinite(videoEl.volume) ? videoEl.volume : 1);
          setIsMuted(!!videoEl.muted);
          const handlePlay = () => {
            setIsPlaying(true);
          };
          const handlePause = () => {
            setIsPlaying(false);
          };
          const handleEnded = () => {
            setIsPlaying(false);
            setIsEnded(true);

            // Capturar valores finales para eventos de like/dislike posteriores
            if (videoElement) {
              const finalDur = videoElement.getDuration();
              const finalTime = videoElement.getCurrentTime();
              setFinalDuration(finalDur);
              setFinalCurrentTime(finalTime);
            }

            // Mostrar controles persistentes cuando termine el video
            setControlsPersistent(true);
            setShowCenterControls(true);

            // Verificar si es el último video de la serie
            if (video && videos.length > 0) {
              const currentIndex = videos.findIndex(
                (v) => v.identifier === video.identifier
              );
              const isLastVideo = currentIndex === videos.length - 1;

              if (isLastVideo) {
                // Es el último video, mostrar pantalla de fin de serie
                setShowSeriesEndScreen(true);
              } else {
                // No es el último video, mostrar autoplay countdown
                setShowAutoplayCountdown(true);
              }
            }
          };
          const handleTimeUpdate = () => {
            if (videoElement.getEnded && !videoElement.getEnded()) {
              setIsEnded(false);
            }
            // Actualizar tiempo actual para la barra de progreso
            setCurrentTime(videoElement.getCurrentTime());
          };

          const handleLoadedMetadata = () => {
            // Actualizar duración para la barra de progreso
            const videoDuration = videoElement.getDuration();
            if (videoDuration > 0) {
              setDuration(videoDuration);
            }
          };

          const handleCanPlay = () => {
            // También intentar obtener la duración cuando el video puede reproducirse
            const videoDuration = videoElement.getDuration();
            if (videoDuration > 0) {
              setDuration(videoDuration);
            }
          };

          const handleDurationChange = () => {
            // Evento específico para cambios en la duración
            const videoDuration = videoElement.getDuration();
            if (videoDuration > 0) {
              setDuration(videoDuration);
            }
          };
          const handleVolumeChangeEvent = () => {
            setVolume(isFinite(videoEl.volume) ? videoEl.volume : 1);
            setIsMuted(!!videoEl.muted || videoEl.volume === 0);
          };

          videoEl.addEventListener('play', handlePlay);
          videoEl.addEventListener('pause', handlePause);
          videoEl.addEventListener('ended', handleEnded);
          videoEl.addEventListener('timeupdate', handleTimeUpdate);
          videoEl.addEventListener('loadedmetadata', handleLoadedMetadata);
          videoEl.addEventListener('canplay', handleCanPlay);
          videoEl.addEventListener('durationchange', handleDurationChange);
          videoEl.addEventListener('volumechange', handleVolumeChangeEvent);

          // Intentar obtener la duración inmediatamente si ya está disponible
          const immediateDuration = videoElement.getDuration();
          if (immediateDuration > 0) {
            setDuration(immediateDuration);
          }

          return () => {
            videoEl.removeEventListener('play', handlePlay);
            videoEl.removeEventListener('pause', handlePause);
            videoEl.removeEventListener('ended', handleEnded);
            videoEl.removeEventListener('timeupdate', handleTimeUpdate);
            videoEl.removeEventListener('loadedmetadata', handleLoadedMetadata);
            videoEl.removeEventListener('canplay', handleCanPlay);
            videoEl.removeEventListener('durationchange', handleDurationChange);
            videoEl.removeEventListener(
              'volumechange',
              handleVolumeChangeEvent
            );
          };
        } else {
          // Ignorar errores
        }
      } else {
        // Ignorar errores
      }
    };

    const timeoutId = setTimeout(setupEventListeners, 100);
    return () => clearTimeout(timeoutId);
  }, [video]);

  // Ocultar pantallas de fin de serie y autoplay cuando cambie el video
  React.useEffect(() => {
    setShowSeriesEndScreen(false);
    setShowAutoplayCountdown(false);
    // setShowAutoplayControls(false);
    setControlsPersistent(false);

    // Resetear valores finales cuando cambie el video
    setFinalDuration(0);
    setFinalCurrentTime(0);
  }, [video]);

  // Efecto para detectar parámetro autoplay en la URL y reproducir automáticamente
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const shouldAutoPlay = urlParams.get('autoplay') === 'true';

    if (shouldAutoPlay && videoPlayerRef.current) {
      const playVideo = async () => {
        try {
          await videoPlayerRef.current?.play();

          // Actualizar el estado de reproducción
          setIsPlaying(true);

          // Limpiar el parámetro autoplay de la URL después de reproducir
          const currentUrl = new URL(window.location.href);
          currentUrl.searchParams.delete('autoplay');
          window.history.replaceState({}, '', currentUrl.toString());
        } catch (error) {
          // Si falla la reproducción automática, limpiar el parámetro de todas formas
          const currentUrl = new URL(window.location.href);
          currentUrl.searchParams.delete('autoplay');
          window.history.replaceState({}, '', currentUrl.toString());
        }
      };

      // Intentar reproducir inmediatamente
      playVideo();

      // También intentar reproducir cuando el video esté listo
      const videoElement = videoPlayerRef.current?.getVideoElement();
      if (videoElement) {
        const handleCanPlay = () => {
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('autoplay') === 'true') {
            playVideo();
          }
        };

        videoElement.addEventListener('canplay', handleCanPlay);
        return () => {
          videoElement.removeEventListener('canplay', handleCanPlay);
        };
      }
    }
  }, [video]);

  // Efecto para manejar el ocultamiento de controles cuando controlsPersistent cambia a false
  React.useEffect(() => {
    if (
      !controlsPersistent &&
      showCenterControls &&
      !isMobile &&
      !isVolumeInteracting
    ) {
      // Si los controles ya no son persistentes y están visibles, iniciar timeout
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }

      hideControlsTimeoutRef.current = setTimeout(() => {
        // Verificar nuevamente antes de ocultar
        if (!isVolumeInteracting) {
          setShowCenterControls(false);
        }
        hideControlsTimeoutRef.current = null;
      }, 3000);
    }
  }, [controlsPersistent, showCenterControls, isMobile, isVolumeInteracting]);

  // Efecto para manejar cambios en la interacción con el volumen
  React.useEffect(() => {
    if (isVolumeInteracting) {
      // Si el usuario está interactuando con el volumen, cancelar cualquier timeout de ocultamiento
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
        hideControlsTimeoutRef.current = null;
      }
      // Asegurar que los controles estén visibles
      setShowCenterControls(true);
    } else if (showCenterControls && !controlsPersistent) {
      // Si dejó de interactuar, iniciar timeout para ocultar controles
      showControlsWithTimeout();
    }
  }, [isVolumeInteracting, showCenterControls, controlsPersistent]);

  // ----------------- Controles UI (play/prev/next) -----------------
  // Función para manejar click en el área del video
  const handleVideoClick = (e: React.MouseEvent) => {
    // No hacer nada si es iOS Safari (usa controles nativos)
    if (isIOS && isSafari) {
      return;
    }

    // Ignorar clics que provienen de controles interactivos
    const target = e.target as HTMLElement;
    if (target.closest('.pointer-events-auto')) {
      return;
    }
    // En desktop: toggle play/pause con clic en cualquier parte del video
    if (!isMobile) {
      // Diferenciar un clic de un doble clic usando timeout
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
        // Doble clic: alternar fullscreen
        handleFullscreenToggle();
      } else {
        clickTimeoutRef.current = setTimeout(() => {
          handlePlayPause();
          clickTimeoutRef.current = null;
        }, 350); // Balance entre responsividad y detección de doble clic
      }
      return;
    }

    // En mobile: toggle play/pause y mostrar controles
    handlePlayPause();
  };

  const handlePlayPause = async () => {
    if (videoPlayerRef.current) {
      const isPaused = videoPlayerRef.current.getPaused();
      if (isPaused) {
        await videoPlayerRef.current.play();
      } else {
        videoPlayerRef.current.pause();
      }
    }

    // En mobile, mostrar controles cuando se pausa/despausa
    if (isMobile) {
      showControlsWithTimeout();
    } else {
      // En desktop, resetear estado persistente y aplicar lógica normal
      setControlsPersistent(false);

      // Iniciar timeout para ocultar controles después de 3 segundos
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowCenterControls(false);
        hideControlsTimeoutRef.current = null;
      }, 3000);
    }
  };

  const handlePrevious = () => {
    if (!video || !onVideoChange || videos.length === 0) return;

    const currentIndex = videos.findIndex(
      (v) => v.identifier === video.identifier
    );
    if (currentIndex > 0) {
      const previousVideo = videos[currentIndex - 1];
      onVideoChange(previousVideo.identifier);
    }

    // Resetear estado persistente y aplicar lógica normal
    setControlsPersistent(false);

    // Iniciar timeout para ocultar controles después de 3 segundos
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      setShowCenterControls(false);
      hideControlsTimeoutRef.current = null;
    }, 3000);

    if (isMobile) setShowCenterControls(false);
  };

  const handleNext = () => {
    if (!video || !onVideoChange || videos.length === 0) return;

    const currentIndex = videos.findIndex(
      (v) => v.identifier === video.identifier
    );
    if (currentIndex < videos.length - 1) {
      const nextVideo = videos[currentIndex + 1];
      onVideoChange(nextVideo.identifier);
    }

    // Resetear estado persistente y aplicar lógica normal
    setControlsPersistent(false);

    // Iniciar timeout para ocultar controles después de 3 segundos
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      setShowCenterControls(false);
      hideControlsTimeoutRef.current = null;
    }, 3000);

    if (isMobile) setShowCenterControls(false);
  };

  const handleRepeat = () => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.seekTo(0);
      videoPlayerRef.current.play();
      setIsEnded(false);
      setIsPlaying(true);
    }

    // Resetear estado persistente - el useEffect se encargará del resto
    setControlsPersistent(false);

    // Para móvil, ocultar inmediatamente
    if (isMobile) {
      setShowCenterControls(false);
    }
  };

  const handleSeek = (time: number) => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.seekTo(time);
      setCurrentTime(time);
    }
  };

  // ----------------- Función para manejar compartir en redes sociales -----------------
  const handleShareClick = (socialNetwork: string) => {
    let duration = 0;
    let currentTime = 0;

    // Si el video ha terminado, usar los valores finales almacenados
    if (isEnded && finalDuration > 0) {
      duration = finalDuration;
      currentTime = finalCurrentTime;
    } else if (videoPlayerRef.current) {
      // Si el video está en reproducción, obtener valores actuales
      duration = videoPlayerRef.current.getDuration();
      currentTime = videoPlayerRef.current.getCurrentTime();
    }

    // Enviar evento de compartir con la red social específica
    videoEvents.handleShare(socialNetwork, duration, currentTime);
  };

  // ----------------- Funciones para la pantalla de fin de serie -----------------
  const handleSeriesEndPrevious = () => {
    setShowSeriesEndScreen(false);
    handlePrevious();
  };

  const handleSeriesEndRepeat = () => {
    setShowSeriesEndScreen(false);
    handleRepeat();
  };

  // const handleSeriesEndRestartCurrent = () => {
  //   setShowSeriesEndScreen(false);
  //   if (videoPlayerRef.current) {
  //     videoPlayerRef.current.seekTo(0);
  //     videoPlayerRef.current.play();
  //     setIsEnded(false);
  //     setIsPlaying(true);
  //   }
  //   // Resetear estado persistente y aplicar lógica normal
  //   setControlsPersistent(false);

  //   // Iniciar timeout para ocultar controles después de 3 segundos
  //   if (hideControlsTimeoutRef.current) {
  //     clearTimeout(hideControlsTimeoutRef.current);
  //   }
  //   hideControlsTimeoutRef.current = setTimeout(() => {
  //     setShowCenterControls(false);
  //     hideControlsTimeoutRef.current = null;
  //   }, 3000);
  // };

  // const handleSeriesEndRestartLastPlayed = () => {
  //   setShowSeriesEndScreen(false);

  //   // Intentar obtener la URL anterior del historial del navegador
  //   if (typeof window !== 'undefined' && window.history.length > 1) {
  //     // Usar el historial del navegador para ir atrás
  //     window.history.back();
  //   } else {
  //     // Si no hay historial o es el mismo video, reiniciar el actual
  //     handleSeriesEndRestartCurrent();
  //   }
  // };

  const handleSeriesEndRestartSeries = () => {
    setShowSeriesEndScreen(false);
    if (videos.length > 0 && onVideoChange) {
      // Ir al primer video de la serie
      onVideoChange(videos[0].identifier);
    }
    // Resetear estado persistente y aplicar lógica normal
    setControlsPersistent(false);

    // Iniciar timeout para ocultar controles después de 3 segundos
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      setShowCenterControls(false);
      hideControlsTimeoutRef.current = null;
    }, 3000);
  };

  // ----------------- Funciones para el autoplay -----------------
  const getNextVideo = (): Source | null => {
    if (!video || !videos.length) return null;

    const currentIndex = videos.findIndex(
      (v) => v.identifier === video.identifier
    );
    if (currentIndex < videos.length - 1) {
      return videos[currentIndex + 1];
    }
    return null;
  };

  const handleAutoplayCancel = () => {
    setShowAutoplayCountdown(false);
    // setShowAutoplayControls(true);
    // Mostrar controles persistentes cuando se cancele el autoplay
    setControlsPersistent(true);
    setShowCenterControls(true);
  };

  const handleAutoplayExecute = () => {
    setShowAutoplayCountdown(false);
    const nextVideo = getNextVideo();
    if (nextVideo && onVideoChange) {
      // Agregar parámetro autoplay=true a la URL actual
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('autoplay', 'true');
      window.history.replaceState({}, '', currentUrl.toString());

      onVideoChange(nextVideo.identifier);
    }
    // Resetear estado persistente y aplicar lógica normal
    setControlsPersistent(false);

    // Iniciar timeout para ocultar controles después de 3 segundos
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      setShowCenterControls(false);
      hideControlsTimeoutRef.current = null;
    }, 3000);
  };

  // const handleAutoplayControlsPrevious = () => {
  //   setShowAutoplayControls(false);
  //   handlePrevious();
  // };

  // const handleAutoplayControlsRepeat = () => {
  //   setShowAutoplayControls(false);
  //   handleRepeat();
  // };

  // const handleAutoplayControlsNext = () => {
  //   setShowAutoplayControls(false);
  //   handleNext();
  // };

  // --------- Loading / vacío ---------
  if (isLoading) {
    return (
      <div className='flex-1 flex items-center justify-center p-4 bg-youtube-darker'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-youtube-red mx-auto'></div>
          <p className='mt-4 text-white'>Cargando video...</p>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className='flex-1 flex items-center justify-center p-4 bg-youtube-darker'>
        <div className='text-center'>
          <div className='w-16 h-16 bg-youtube-gray rounded-lg mx-auto mb-4 flex items-center justify-center'>
            <svg
              className='w-8 h-8 text-white'
              fill='currentColor'
              viewBox='0 0 20 20'
            >
              <path
                fillRule='evenodd'
                d='M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z'
                clipRule='evenodd'
              />
            </svg>
          </div>
          <h3 className='text-lg font-medium text-white mb-2'>
            Selecciona un video
          </h3>
          <p className='text-youtube-light-gray'>
            Haz clic en un video de la lista para comenzar a reproducirlo
          </p>
        </div>
      </div>
    );
  }

  // --------- Render ---------
  return (
    <div className='flex-1 flex flex-col bg-youtube-darker h-full'>
      {/* <div className='bg-youtube-dark border-b border-youtube-gray p-4'>
        <div className='flex-1 min-w-0'>
          <h1 className='text-xl font-semibold text-white truncate'>
            {video.name}
          </h1>

        </div>
      </div> */}

      <div className='flex-1 min-h-0 h-full'>
        <div
          ref={videoContainerRef}
          className='w-full h-full bg-black relative'
        >
          {/* area que captura pointer events */}
          <div
            className='relative w-full h-full'
            onClick={handleVideoClick}
            onMouseMove={handleDesktopMouseMove}
            onMouseEnter={handleDesktopMouseEnter}
            onMouseLeave={handleDesktopMouseLeave}
          >
            <VideoPlayer
              ref={videoPlayerRef}
              src={video.src}
              width='100%'
              height='100%'
              userId={userId}
              url={window.location.href}
              group={video.group}
            />

            {/* Título del video - esquina superior izquierda, visible con los controles */}
            <div
              className={`absolute top-2 left-2 md:top-3 md:left-3 z-40 transition-opacity duration-150 ${
                showCenterControls ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className='inline-flex items-center px-3 py-1.5 rounded-2xl  text-white text-[11px] md:text-lg font-semibold max-w-[70vw]'>
                <span className='truncate'>{video.name}</span>
              </div>
            </div>

            {/* Fullscreen - siempre visible */}
            <div
              className='absolute right-2 md:right-4 z-60 pointer-events-auto'
              style={{
                bottom:
                  isIOS && isSafari && isFullscreen
                    ? `${Math.max(64, safariBottomPadding - 20)}px` // Ajustar para Safari iOS en fullscreen
                    : '64px', // Default: 64px para móvil, 96px para desktop se maneja en la clase
              }}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              <FullscreenButton
                isFullscreen={isFullscreen}
                onClick={handleFullscreenToggle}
              />
            </div>

            {/* Overlay central: siempre con pointer-events-none para no interferir */}
            {/* Ocultar controles centrales en iOS Safari (usa controles nativos) */}
            {!(isIOS && isSafari) && (
              <div
                className={`absolute inset-0 z-50 flex items-center justify-center transition-opacity duration-150 pointer-events-none ${
                  showCenterControls ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className='pointer-events-auto'>
                  <VideoCenterControls
                    isVisible={showCenterControls}
                    isPlaying={isPlaying}
                    hasPrevious={
                      video
                        ? videos.findIndex(
                            (v) => v.identifier === video.identifier
                          ) > 0
                        : false
                    }
                    hasNext={
                      video
                        ? videos.findIndex(
                            (v) => v.identifier === video.identifier
                          ) <
                          videos.length - 1
                        : false
                    }
                    onPlayPause={handlePlayPause}
                    onPrevious={handlePrevious}
                    onNext={handleNext}
                    onRepeat={handleRepeat}
                    isEnded={isEnded}
                    isLiked={isLiked}
                    isDisliked={isDisliked}
                    isLikesLoading={isLikesLoading}
                    onLike={handleLike}
                    onDislike={handleDislike}
                    onShareClick={() => setIsShareModalOpen(true)}
                  />
                </div>
              </div>
            )}

            {/* Controles inferiores */}
            {/* En iOS Safari: solo botones de acción (like, dislike, compartir) */}
            {isIOS && isSafari ? (
              <VideoActionButtons
                isVisible={true} // Siempre visible en iOS Safari
                onShareClick={() => setIsShareModalOpen(true)}
                isLiked={isLiked}
                isDisliked={isDisliked}
                isLikesLoading={isLikesLoading}
                onLike={handleLike}
                onDislike={handleDislike}
                isEnded={isEnded}
              />
            ) : (
              // En otros navegadores: controles completos con barra de progreso
              <div
                className={`absolute left-2 md:left-4 z-50 transition-opacity duration-150 pointer-events-none w-full ${
                  showCenterControls ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  bottom: '8px', // Default bottom para móvil, 16px para desktop se maneja en la clase
                }}
              >
                <div className='pointer-events-auto'>
                  <VideoControls
                    // videoTitle={video.name}
                    // isFullscreen={isFullscreen}
                    isVisible={showCenterControls}
                    onMouseEnter={() => {}}
                    onMouseLeave={() => {}}
                    onVideoClick={() => {}}
                    onShareClick={() => setIsShareModalOpen(true)}
                    currentTime={currentTime}
                    duration={duration}
                    onSeek={handleSeek}
                    isLiked={isLiked}
                    isDisliked={isDisliked}
                    isLikesLoading={isLikesLoading}
                    onLike={handleLike}
                    onDislike={handleDislike}
                    isEnded={isEnded}
                    volume={isMuted ? 0 : volume}
                    isMuted={isMuted}
                    onVolumeChange={(v) => {
                      if (!videoPlayerRef.current) return;
                      const el = videoPlayerRef.current.getVideoElement();
                      if (!el) return;
                      el.volume = Math.max(0, Math.min(v, 1));
                      if (v > 0 && el.muted) {
                        el.muted = false;
                      }
                      setVolume(el.volume);
                      setIsMuted(el.muted || el.volume === 0);
                    }}
                    onMuteToggle={() => {
                      if (!videoPlayerRef.current) return;
                      const el = videoPlayerRef.current.getVideoElement();
                      if (!el) return;
                      el.muted = !el.muted;
                      // Si desmuteamos y el volumen está en 0, poner un valor por defecto
                      if (!el.muted && el.volume === 0) {
                        el.volume = 1;
                      }
                      setVolume(el.volume);
                      setIsMuted(el.muted || el.volume === 0);
                    }}
                    onVolumeInteractionChange={setIsVolumeInteracting}
                  />
                </div>
              </div>
            )}

            <ShareModal
              isOpen={isShareModalOpen}
              onClose={() => setIsShareModalOpen(false)}
              videoTitle={video.name}
              onSocialShare={handleShareClick}
            />

            {/* Pantalla de fin de serie */}
            <SeriesEndScreen
              isVisible={showSeriesEndScreen}
              hasPrevious={
                video
                  ? videos.findIndex((v) => v.identifier === video.identifier) >
                    0
                  : false
              }
              onPrevious={handleSeriesEndPrevious}
              onRepeat={handleSeriesEndRepeat}
              // onRestartCurrent={handleSeriesEndRestartLastPlayed}
              onRestartSeries={handleSeriesEndRestartSeries}
              isLiked={isLiked}
              isDisliked={isDisliked}
              isLikesLoading={isLikesLoading}
              onLike={handleLike}
              onDislike={handleDislike}
            />

            {/* Autoplay Countdown */}
            <AutoplayCountdown
              isVisible={showAutoplayCountdown}
              nextVideo={getNextVideo()}
              onCancel={handleAutoplayCancel}
              onAutoPlay={handleAutoplayExecute}
              countdownSeconds={4}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayerContainer;
