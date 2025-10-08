import { useState, useEffect } from 'react';

interface DeviceDetection {
  isMobile: boolean;
  isDesktop: boolean;
  isTablet: boolean;
  screenWidth: number;
  isLandscape: boolean;
  isPortrait: boolean;
  isIOS: boolean;
  isSafari: boolean;
  iOSVersion: number | null;
  safariVersion: number | null;
}

export default function useDeviceDetection(): DeviceDetection {
  const [deviceInfo, setDeviceInfo] = useState<DeviceDetection>({
    isMobile: false,
    isDesktop: false,
    isTablet: false,
    screenWidth: 0,
    isLandscape: false,
    isPortrait: false,
    isIOS: false,
    isSafari: false,
    iOSVersion: null,
    safariVersion: null,
  });

  useEffect(() => {
    const updateDeviceInfo = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      // Detectar orientación
      const isLandscape = width > height;
      const isPortrait = height > width;

      // Detectar móvil de manera más robusta
      // Considerar tanto ancho como altura, y user agent
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobileUserAgent =
        /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
          userAgent
        );

      // Detectar iOS y Safari
      const isIOS = /iphone|ipad|ipod/i.test(userAgent);
      // Detectar Safari de manera más específica: debe ser Safari y NO Chrome, Edge, Firefox, etc.
      const isSafari =
        /safari/i.test(userAgent) &&
        !/chrome/i.test(userAgent) &&
        !/crios/i.test(userAgent) &&
        !/fxios/i.test(userAgent) &&
        !/edg/i.test(userAgent) &&
        !/firefox/i.test(userAgent);

      // Detectar versión de iOS
      let iOSVersion: number | null = null;
      if (isIOS) {
        const match = userAgent.match(/os (\d+)_/i);
        if (match && match[1]) {
          iOSVersion = parseInt(match[1], 10);
        }
      }

      // Detectar versión de Safari
      let safariVersion: number | null = null;
      if (isSafari) {
        const match = userAgent.match(/version\/(\d+)/i);
        if (match && match[1]) {
          safariVersion = parseInt(match[1], 10);
        }
      }

      // Un dispositivo es móvil si:
      // 1. El user agent indica que es móvil, O
      // 2. El ancho es menor a 768px Y la altura también es menor a 768px (ambas dimensiones pequeñas)
      const isMobile = isMobileUserAgent || (width < 768 && height < 768);

      // Definir breakpoints para desktop/tablet
      const isTablet = !isMobile && width >= 768 && width < 1024;
      const isDesktop = !isMobile && width >= 1024;

      setDeviceInfo({
        isMobile,
        isDesktop,
        isTablet,
        screenWidth: width,
        isLandscape,
        isPortrait,
        isIOS,
        isSafari,
        iOSVersion,
        safariVersion,
      });
    };

    // Configurar información inicial
    updateDeviceInfo();

    // Escuchar cambios de tamaño de ventana
    window.addEventListener('resize', updateDeviceInfo);

    // Cleanup
    return () => {
      window.removeEventListener('resize', updateDeviceInfo);
    };
  }, []);

  return deviceInfo;
}
