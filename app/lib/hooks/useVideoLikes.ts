import { useState, useEffect, useCallback } from 'react';

export type LikeStatus = 'like' | 'dislike' | null;

interface VideoLikeData {
  status: LikeStatus;
  hasBeenSentToAPI: {
    like: boolean;
    dislike: boolean;
  };
}

interface UseVideoLikesProps {
  userId: string;
  videoId: string;
  onLikeEvent?: (action: 'like' | 'dislike', isNewInteraction: boolean) => void;
}

export default function useVideoLikes({
  userId,
  videoId,
  onLikeEvent,
}: UseVideoLikesProps) {
  const [likeStatus, setLikeStatus] = useState<LikeStatus>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Clave única para localStorage
  const storageKey = `video_likes_${userId}_${videoId}`;

  // Cargar estado inicial desde localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const data: VideoLikeData = JSON.parse(stored);
        setLikeStatus(data.status);
      }
    } catch (error) {
      // Ignorar errores
    }
  }, [storageKey]);

  // Función para obtener datos del localStorage
  const getStoredData = useCallback((): VideoLikeData => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      // Ignorar errores
    }

    // Datos por defecto
    return {
      status: null,
      hasBeenSentToAPI: {
        like: false,
        dislike: false,
      },
    };
  }, [storageKey]);

  // Función para guardar datos en localStorage
  const saveToStorage = useCallback(
    (data: VideoLikeData) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch (error) {
        // Ignorar errores
      }
    },
    [storageKey]
  );

  // Función para manejar click en like
  const handleLike = useCallback(async () => {
    if (isLoading) return;

    setIsLoading(true);
    const currentData = getStoredData();

    try {
      if (likeStatus === 'like') {
        // Ya tenía like, ahora lo quito
        const newData: VideoLikeData = {
          ...currentData,
          status: null,
        };

        setLikeStatus(null);
        saveToStorage(newData);

        // No enviar evento a la API porque ya se había enviado antes
      } else {
        // No tenía like, ahora lo pongo
        const newData: VideoLikeData = {
          ...currentData,
          status: 'like',
        };

        setLikeStatus('like');
        saveToStorage(newData);

        // Verificar si necesitamos enviar evento a la API
        const shouldSendToAPI = !currentData.hasBeenSentToAPI.like;

        if (shouldSendToAPI) {
          // Marcar como enviado a la API
          newData.hasBeenSentToAPI.like = true;
          saveToStorage(newData);

          // Enviar evento a la API
          if (onLikeEvent) {
            onLikeEvent('like', true);
          }
        }
      }
    } catch (error) {
      // Revertir estado en caso de error
      setLikeStatus(likeStatus);
    } finally {
      setIsLoading(false);
    }
  }, [likeStatus, isLoading, getStoredData, saveToStorage, onLikeEvent]);

  // Función para manejar click en dislike
  const handleDislike = useCallback(async () => {
    if (isLoading) return;

    setIsLoading(true);
    const currentData = getStoredData();

    try {
      if (likeStatus === 'dislike') {
        // Ya tenía dislike, ahora lo quito
        const newData: VideoLikeData = {
          ...currentData,
          status: null,
        };

        setLikeStatus(null);
        saveToStorage(newData);

        // No enviar evento a la API porque ya se había enviado antes
      } else {
        // No tenía dislike, ahora lo pongo
        const newData: VideoLikeData = {
          ...currentData,
          status: 'dislike',
        };

        setLikeStatus('dislike');
        saveToStorage(newData);

        // Verificar si necesitamos enviar evento a la API
        const shouldSendToAPI = !currentData.hasBeenSentToAPI.dislike;

        if (shouldSendToAPI) {
          // Marcar como enviado a la API
          newData.hasBeenSentToAPI.dislike = true;
          saveToStorage(newData);

          // Enviar evento a la API
          if (onLikeEvent) {
            onLikeEvent('dislike', true);
          }
        }
      }
    } catch (error) {
      // Revertir estado en caso de error
      setLikeStatus(likeStatus);
    } finally {
      setIsLoading(false);
    }
  }, [likeStatus, isLoading, getStoredData, saveToStorage, onLikeEvent]);

  return {
    likeStatus,
    isLoading,
    handleLike,
    handleDislike,
    isLiked: likeStatus === 'like',
    isDisliked: likeStatus === 'dislike',
  };
}
