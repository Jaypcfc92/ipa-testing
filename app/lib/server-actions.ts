'use server';
import dynamoDbDocumentClient from './dynamo';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const transformURL = (url: string) => {
  // Para URLs de videos, extraer el parámetro 'video'
  const videoMatch = url.match(/[?&]video=([^&]+)/);
  if (videoMatch) {
    return videoMatch[1]; // Retorna el ID del video
  }

  // Para URLs de PDFs, extraer el parámetro 'id' o similar
  const pdfMatch = url.match(/[?&]id=([^&]+)/);
  if (pdfMatch) {
    return pdfMatch[1]; // Retorna el ID del PDF
  }

  // Fallback: extraer el último segmento de la URL antes de los parámetros
  const match = url.match(/(?<=\/)([^/?]+)(?=\?)/);
  return match ? match[1] : url; // If no match, return the original URL
};

export default async function createLog({
  action,
  url,
  userId,
  type,
  group,
  duration,
  currentTime,
}: {
  action: string;
  url: string;
  userId: string;
  type: string;
  group: string;
  duration?: number;
  currentTime?: number;
}) {
  try {
    const newEvent = {
      id: uuidv4(), // Genera un ID único
      url: transformURL(url),
      userId,
      event: action,
      type,
      group,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'not-processed',
      duration,
      currentTime,
    };

    const params = {
      TableName: 'captura-de-eventos-prod', // Cambia esto por el nombre de tu tabla
      Item: newEvent,
    };

    await dynamoDbDocumentClient.send(new PutCommand(params));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error al guardar el evento:', error);
  }
}
