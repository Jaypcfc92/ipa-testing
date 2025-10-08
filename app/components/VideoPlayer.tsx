import React, {
  useRef,
  useImperativeHandle,
  forwardRef,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { FaPlay } from 'react-icons/fa';
import useVideoEvents from '@/app/lib/hooks/useVideoEvents';
import useDeviceDetection from '@/app/lib/hooks/useDeviceDetection';

interface VideoPlayerProps {
  src: string;
  width: string;
  height: string;
  userId: string;
  url: string;
  group: string | undefined;
}

export interface VideoPlayerRef {
  play: () => Promise<void>;
  pause: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (time: number) => void;
  getPaused: () => boolean;
  getEnded: () => boolean;
  getVideoElement: () => HTMLVideoElement | null;
}

const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(
  ({ src, width, height, userId, url, group = '0' }, ref) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const { isMobile, isPortrait, isIOS, isSafari, iOSVersion } =
      useDeviceDetection();
    const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const stallCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const loadAttemptRef = useRef<number>(0);
    const placeholderHiddenRef = useRef<boolean>(false); // Ref para evitar múltiples llamadas a setShowPlaceholder
    const userHasInteractedRef = useRef<boolean>(false); // Persiste entre cambios de video

    // Estado para controlar el placeholder (solo en iOS que NO sea Safari)
    const [showPlaceholder, setShowPlaceholder] = useState(isIOS && !isSafari);
    // Control de mute basado en interacción del usuario
    const [videoMuted, setVideoMuted] = useState<boolean>(isIOS || isSafari);

    // Función helper para ocultar el placeholder solo una vez
    const hidePlaceholder = useCallback(() => {
      if (!placeholderHiddenRef.current) {
        placeholderHiddenRef.current = true;
        setShowPlaceholder(false);
      }
    }, []);

    // Efecto para configurar el video en iOS/Safari
    useEffect(() => {
      if ((isIOS || isSafari) && videoRef.current) {
        const video = videoRef.current;

        // Resetear contador de intentos
        loadAttemptRef.current = 0;
        placeholderHiddenRef.current = false;

        // Forzar carga inicial solo si es necesario
        const handleLoadStart = () => {
          // Intentar cargar si está en estado inicial (solo una vez)
          if (video.readyState < 1 && loadAttemptRef.current === 0) {
            loadAttemptRef.current++;
            video.load();
          }
        };

        // Ocultar placeholder cuando el video comienza a reproducirse
        const handlePlay = () => {
          hidePlaceholder();
        };

        // También ocultar cuando está reproduciendo
        const handlePlaying = () => {
          hidePlaceholder();
        };

        // Manejar cuando el video se detiene esperando datos (congelamiento)
        const handleWaiting = () => {
          // Evitar reintentos excesivos
          if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
          }

          // Solo reintentar si no hemos intentado demasiadas veces
          if (loadAttemptRef.current < 3) {
            retryTimeoutRef.current = setTimeout(() => {
              if (video.readyState < 3 && !video.paused) {
                loadAttemptRef.current++;
                // Solo recargar si realmente es necesario
                if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
                  video.load();
                }
              }
            }, 3000); // Aumentado a 3 segundos para dar más tiempo
          }
        };

        // Manejar stalled de manera menos agresiva
        const handleStalled = () => {
          // Solo actuar si está realmente congelado y no hemos reintentado mucho
          if (video.readyState < 3 && loadAttemptRef.current < 3) {
            setTimeout(() => {
              if (
                video.readyState < 3 &&
                !video.paused &&
                video.networkState === HTMLMediaElement.NETWORK_LOADING
              ) {
                loadAttemptRef.current++;
                const currentTime = video.currentTime;
                video.load();
                // Restaurar posición solo después de que se cargue
                const restorePosition = () => {
                  video.removeEventListener('loadedmetadata', restorePosition);
                  video.currentTime = currentTime;
                };
                video.addEventListener('loadedmetadata', restorePosition);
              }
            }, 2000);
          }
        };

        // Manejar errores con reintentos limitados
        const handleError = () => {
          const videoError = video.error;

          // Solo reintentar para ciertos tipos de errores y si no hemos reintentado mucho
          if (videoError && loadAttemptRef.current < 2) {
            // MEDIA_ERR_NETWORK (2) o MEDIA_ERR_SRC_NOT_SUPPORTED (4) son recuperables
            if (videoError.code === 2 || videoError.code === 4) {
              if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
              }

              retryTimeoutRef.current = setTimeout(() => {
                if (video.error) {
                  loadAttemptRef.current++;
                  video.load();
                }
              }, 2000);
            }
          }
        };

        video.addEventListener('loadstart', handleLoadStart);
        video.addEventListener('play', handlePlay);
        video.addEventListener('playing', handlePlaying);
        video.addEventListener('waiting', handleWaiting);
        video.addEventListener('stalled', handleStalled);
        video.addEventListener('error', handleError);

        // Limpiar event listeners y timers
        return () => {
          video.removeEventListener('loadstart', handleLoadStart);
          video.removeEventListener('play', handlePlay);
          video.removeEventListener('playing', handlePlaying);
          video.removeEventListener('waiting', handleWaiting);
          video.removeEventListener('stalled', handleStalled);
          video.removeEventListener('error', handleError);

          if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
          }
          if (stallCheckIntervalRef.current) {
            clearInterval(stallCheckIntervalRef.current);
          }
        };
      }
    }, [isIOS, isSafari, src, iOSVersion, hidePlaceholder]);

    // Efecto para resetear el placeholder cuando cambie el src del video
    useEffect(() => {
      if (isIOS && !isSafari) {
        // Mostrar placeholder solo en iOS que NO sea Safari
        setShowPlaceholder(true);
        placeholderHiddenRef.current = false;
      } else {
        // No mostrar placeholder en otros casos
        setShowPlaceholder(false);
        placeholderHiddenRef.current = true;
      }

      // Mantener mute basado en interacción previa
      // Si ya hubo interacción, NO volver a mutear
      if (userHasInteractedRef.current) {
        setVideoMuted(false);
      }
    }, [src, isIOS, isSafari]);

    // Exponer métodos del video al componente padre
    useImperativeHandle(ref, () => ({
      play: async () => {
        if (videoRef.current) {
          try {
            const video = videoRef.current;

            // En iOS, asegurar que el video esté cargado antes de reproducir
            if (isIOS && video.readyState < 2) {
              video.load();

              // Esperar a que se carguen suficientes datos
              await new Promise((resolve) => {
                let resolved = false;

                const handleCanPlay = () => {
                  if (!resolved) {
                    resolved = true;
                    cleanup();
                    resolve(void 0);
                  }
                };

                const handleLoadedData = () => {
                  if (!resolved) {
                    resolved = true;
                    cleanup();
                    resolve(void 0);
                  }
                };

                const cleanup = () => {
                  video.removeEventListener('canplay', handleCanPlay);
                  video.removeEventListener('loadeddata', handleLoadedData);
                };

                video.addEventListener('canplay', handleCanPlay);
                video.addEventListener('loadeddata', handleLoadedData);

                // Timeout de seguridad más largo para dispositivos lentos
                setTimeout(() => {
                  if (!resolved) {
                    resolved = true;
                    cleanup();
                    resolve(void 0);
                  }
                }, 5000); // Aumentado a 5 segundos para conexiones lentas
              });
            }

            // Desmutear en iOS/Safari cuando el usuario interactúe
            if ((isIOS || isSafari) && video.muted) {
              video.muted = false;
              video.volume = 1.0;
              setVideoMuted(false);
              userHasInteractedRef.current = true;
            }

            // Manejo compatible de play() para Safari antiguo
            const playPromise = video.play();

            // Safari antiguo (< iOS 10) no devuelve Promise
            if (playPromise !== undefined) {
              await playPromise;
            }

            // Iniciar monitoreo de congelamiento solo en iOS < 14
            // iOS 14+ maneja esto mucho mejor nativamente
            if (
              isIOS &&
              (!iOSVersion || iOSVersion < 14) &&
              stallCheckIntervalRef.current === null
            ) {
              let lastTime = video.currentTime;
              let stallCount = 0;

              stallCheckIntervalRef.current = setInterval(() => {
                if (!video.paused && !video.ended) {
                  if (video.currentTime === lastTime && video.readyState < 3) {
                    stallCount++;

                    // Aumentar umbral a 5 segundos para evitar falsos positivos
                    if (stallCount >= 5 && loadAttemptRef.current < 3) {
                      loadAttemptRef.current++;
                      const currentTime = video.currentTime;
                      video.load();

                      const restoreAndPlay = () => {
                        video.removeEventListener(
                          'loadedmetadata',
                          restoreAndPlay
                        );
                        video.currentTime = currentTime;
                        const playPromise = video.play();
                        if (playPromise !== undefined) {
                          playPromise.catch(() => {
                            video.muted = true;
                            video.play().catch(() => {});
                          });
                        }
                      };
                      video.addEventListener('loadedmetadata', restoreAndPlay);
                      stallCount = 0;
                    }
                  } else {
                    stallCount = 0;
                  }
                  lastTime = video.currentTime;
                }
              }, 1000);
            }
          } catch (error) {
            // En iOS/Safari, si falla, intentar con muted
            if ((isIOS || isSafari) && videoRef.current) {
              try {
                const v = videoRef.current;
                v.muted = true;
                const playPromise = v.play();
                // Manejar tanto Promise como no-Promise
                if (playPromise !== undefined) {
                  await playPromise;
                }

                // Si ya hubo interacción previa, intentar desmutear inmediatamente
                if (userHasInteractedRef.current) {
                  setTimeout(() => {
                    v.muted = false;
                    v.volume = 1.0;
                    setVideoMuted(false);
                  }, 100); // Pequeño delay para que Safari acepte el cambio
                }
              } catch (mutedError) {
                // Si falla incluso con muted, puede ser un problema de permisos o recursos
                // console.error('[iOS/Safari] Failed to play video:', mutedError);
              }
            }
          }
        }
      },
      pause: () => {
        if (videoRef.current) {
          videoRef.current.pause();

          // Limpiar monitoreo de congelamiento
          if (stallCheckIntervalRef.current) {
            clearInterval(stallCheckIntervalRef.current);
            stallCheckIntervalRef.current = null;
          }
        }
      },
      getCurrentTime: () => {
        return videoRef.current?.currentTime || 0;
      },
      getDuration: () => {
        return videoRef.current?.duration || 0;
      },
      seekTo: (time: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
        }
      },
      getPaused: () => {
        const paused = videoRef.current?.paused ?? true;
        return paused;
      },
      getEnded: () => {
        return videoRef.current?.ended || false;
      },
      getVideoElement: () => {
        return videoRef.current;
      },
    }));

    // Función para manejar el click en el botón de play del placeholder
    const handlePlaceholderPlayClick = async (e: React.MouseEvent) => {
      e.stopPropagation(); // Evitar que el evento se propague al contenedor

      if (videoRef.current) {
        try {
          await videoRef.current.play();
          hidePlaceholder();
          // Marcar interacción del usuario
          userHasInteractedRef.current = true;
          setVideoMuted(false);
        } catch (error) {
          // Ignore error
        }
      }
    };

    const {
      handlePause,
      handlePlay,
      handleEnded,
      handleVolumeChange,
      handleSeeking,
      handleSeeked,
      handleRateChange,
      handleCanPlay,
      handleCanPlayThrough,
      handleLoadedMetaData,
      handleTimeUpdate,
      handleProgress,
      handleStalled,
      handleSuspended,
      handleError,
    } = useVideoEvents({ url, userId: userId ?? '', group });

    return (
      <div
        className='relative'
        style={{
          width,
          height,
          // Estilos específicos solo para iOS Safari
          ...(isIOS &&
            isSafari && {
              WebkitUserSelect: 'none',
              userSelect: 'none',
              WebkitTouchCallout: 'none',
              WebkitTapHighlightColor: 'transparent',
            }),
        }}
      >
        {/* Placeholder visible mientras el video carga en iOS (que NO sea Safari) */}
        {/* Botón de Play para iOS - se muestra hasta que el usuario inicie la reproducción */}
        {showPlaceholder && isIOS && !isSafari && (
          <div
            className='absolute inset-0 z-10 bg-black/40 flex items-center justify-center'
            style={{ pointerEvents: 'auto' }}
            onClick={(e) => e.stopPropagation()} // Evitar propagación al contenedor
          >
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={handlePlaceholderPlayClick}
                className='
                  w-16 h-16 md:w-20 md:h-20 flex items-center justify-center
                  text-white hover:scale-110
                  transition-all duration-200 ease-in-out
                '
                title='Reproducir'
              >
                <FaPlay className='w-8 h-8 md:w-10 md:h-10 ml-1' />
              </button>
              <span className='text-xs md:text-sm font-semibold text-white'>
                Reproducir
              </span>
            </div>
          </div>
        )}

        <video
          ref={videoRef}
          src={src}
          width={width}
          height={height}
          controls={isIOS && isSafari} // Mostrar controles nativos solo en iOS Safari
          playsInline={true}
          muted={videoMuted} // Controlado por estado, respeta interacción del usuario
          preload={'metadata'} // Cargar más datos en iOS/Safari para mostrar primer frame
          controlsList='nodownload noplaybackrate'
          disablePictureInPicture={true}
          onContextMenu={(e) => e.preventDefault()}
          draggable={false}
          // crossOrigin='anonymous' // Para videos de S3
          className={`w-full h-full ${
            isMobile && isPortrait ? 'object-contain' : ''
          }`}
          style={{
            // Estilos específicos solo para iOS Safari
            ...(isIOS &&
              isSafari && {
                WebkitUserSelect: 'none',
                userSelect: 'none',
                WebkitTouchCallout: 'none',
                WebkitTapHighlightColor: 'transparent',
              }),
          }}
          onPause={handlePause}
          onPlay={handlePlay}
          onEnded={handleEnded}
          onTimeUpdate={handleTimeUpdate}
          onProgress={handleProgress}
          onVolumeChange={handleVolumeChange}
          onSeeking={handleSeeking}
          onSeeked={handleSeeked}
          onRateChange={handleRateChange}
          onCanPlay={(e) => handleCanPlay(e)}
          onCanPlayThrough={handleCanPlayThrough}
          onLoadedMetadata={handleLoadedMetaData}
          onError={handleError}
          onStalled={handleStalled}
          onSuspend={handleSuspended}
          // onWaiting={(e) => {
          //   if (isIOS) {
          //     console.log('[iOS] Video waiting event triggered');
          //   }
          // }}
        >
          <track kind='captions' />
        </video>
      </div>
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
