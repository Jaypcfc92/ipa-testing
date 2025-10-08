import { v4 as uuidv4 } from 'uuid';

export const PUBLIC_URL =
  process.env.NEXT_PUBLIC_URL ?? 'http://localhost:3000';

export type Source = {
  id: string;
  name: string;
  src: string;
  identifier: string;
  extension: string;
  group: string;
};
export const groups = [
  // ids de los grupos en bd
  'cmfyoa3og000m04l8f39i77dg', // Grupo 1
  'cmfyo91cs000b04l8f7f8cgfd', // Grupo 2
  'cmfyodm77000n04l86z7agnbn', // Grupo 3
  'cmfyoqegk000004l887l1hz0x', // Grupo 4
];

// Nueva constante con estructura completa de prueba
export const testVideosInformation: Source[] = [
  // Grupo 1 - 5 videos
  {
    id: uuidv4(),
    name: 'Episodio 1 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-1/CAPITULO 1 - VERSION A_SUB ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo9dj2000c04l8e7ci29wh', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoa3og000m04l8f39i77dg', // id del grupo en bd (Grupo 1)
  },
  {
    id: uuidv4(),
    name: 'Episodio 2 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-1/CAPITULO 2 - VERSION A - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo9h8w000d04l8e2kb2se2', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoa3og000m04l8f39i77dg', // id del grupo en bd (Grupo 1)
  },
  {
    id: uuidv4(),
    name: 'Episodio 3 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-1/CAPITULO 3 - VERSION A - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo9l3o000e04l8cy3gbw8a', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoa3og000m04l8f39i77dg', // id del grupo en bd (Grupo 1)
  },
  {
    id: uuidv4(),
    name: 'Episodio 4 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-1/CAPITULO 4 - VERSION A - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo9ov2000f04l8gcqt3jlt', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoa3og000m04l8f39i77dg', // id del grupo en bd (Grupo 1)
  },
  {
    id: uuidv4(),
    name: 'Episodio 5 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-1/CAPITULO 5 - VERSION A - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo9z8v000l04l8bzgu3oha', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoa3og000m04l8f39i77dg', // id del grupo en bd (Grupo 1)
  },
  // Grupo 2 - 5 videos
  {
    id: uuidv4(),
    name: 'Episodio 1 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-2/CAPITULO 1 - VERSION B - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo8arm000604l88uy4h3op', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyo91cs000b04l8f7f8cgfd', // id del grupo en bd (Grupo 2)
  },
  {
    id: uuidv4(),
    name: 'Episodio 2 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-2/CAPITULO 2 - VERSION B - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo8gxt000704l8dtwr9lpj', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyo91cs000b04l8f7f8cgfd', // id del grupo en bd (Grupo 2)
  },
  {
    id: uuidv4(),
    name: 'Episodio 3 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-2/CAPITULO 3 - VERSION B - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo8lhk000804l89bm48w6h', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyo91cs000b04l8f7f8cgfd', // id del grupo en bd (Grupo 2)
  },
  {
    id: uuidv4(),
    name: 'Episodio 4 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-2/CAPITULO 4 - VERSION B - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo8rbj000904l80yqyff45', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyo91cs000b04l8f7f8cgfd', // id del grupo en bd (Grupo 2)
  },
  {
    id: uuidv4(),
    name: 'Episodio 5 de 5 | Rumbos cruzados',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-2/CAPITULO 5 - VERSION B - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyo8v8p000a04l89cfn9zqq', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyo91cs000b04l8f7f8cgfd', // id del grupo en bd (Grupo 2)
  },

  // Grupo 3 - 1 video
  {
    id: uuidv4(),
    name: 'Contenido inédito',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-3/BM - EXPERIMENTO SOCIAL - ESPAÑOL - SINCRED.mp4`,
    identifier: 'cmfyodw16000v04l8cteg96ka', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyodm77000n04l86z7agnbn', // id del grupo en bd (Grupo 3)
  },

  // Grupo 4 - 5 videos
  {
    id: uuidv4(),
    name: 'Episodio 1 de 5',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-4/Episodio 1 de 5.mp4`,
    identifier: 'cmfyoqmxy000104l8cf791o9m', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoqegk000004l887l1hz0x', // id del grupo en bd (Grupo 4)
  },
  {
    id: uuidv4(),
    name: 'Episodio 2 de 5',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-4/Episodio 2 de 5.mp4`,
    identifier: 'cmfyoqqrh000204l84g001yg6', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoqegk000004l887l1hz0x', // id del grupo en bd (Grupo 4)
  },
  {
    id: uuidv4(),
    name: 'Episodio 3 de 5',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-4/Episodio 3 de 5.mp4`,
    identifier: 'cmfyoqtys000304l8g2wp1aun', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoqegk000004l887l1hz0x', // id del grupo en bd (Grupo 4)
  },
  {
    id: uuidv4(),
    name: 'Episodio 4 de 5',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-4/Episodio 4 de 5.mp4`,
    identifier: 'cmfyoqxcv000404l833mn4085', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoqegk000004l887l1hz0x', // id del grupo en bd (Grupo 4)
  },
  {
    id: uuidv4(),
    name: 'Episodio 5 de 5',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/grupo-4/Episodio 5 de 5.mp4`,
    identifier: 'cmfyorpsb000504l82yzj56kw', //id de la tabla videos en bd para este video
    extension: 'mp4',
    group: 'cmfyoqegk000004l887l1hz0x', // id del grupo en bd (Grupo 4)
  },
];

// Mantener la estructura original por compatibilidad
export const videosInformation: Source[] = [
  {
    id: uuidv4(),
    name: 'IPA_1',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/clyev3eko01uols7e5buwzqc3.mp4`,
    identifier: 'clyev3eko01uols7e5buwzqc3',
    extension: 'mp4',
    group: '1',
  },
  {
    id: uuidv4(),
    name: 'IPA_2',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/clyev3eko01upls7ekrkeada8.mp4`,
    identifier: 'clyev3eko01upls7ekrkeada8',
    extension: 'mp4',
    group: '1',
  },
  {
    id: uuidv4(),
    name: 'IPA_3',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/clyev3eko01uqls7e3dv3denk.mp4`,
    identifier: 'clyev3eko01uqls7e3dv3denk',
    extension: 'mp4',
    group: '2',
  },
  {
    id: uuidv4(),
    name: 'IPA_4',
    src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/clyopc6ek000408lfbdh1b6b1.mp4`,
    identifier: 'clyopc6ek000408lfbdh1b6b1',
    extension: 'mp4',
    group: '2',
  },
];

// Funciones helper para el nuevo sistema de videos por grupo
export const getVideosByGroup = (groupId: string): Source[] => {
  return videosInformation.filter((video) => video.group === groupId);
};

export const getVideoByIdentifier = (
  identifier: string
): Source | undefined => {
  return videosInformation.find((video) => video.identifier === identifier);
};

export const getGroupByVideoIdentifier = (
  identifier: string
): string | undefined => {
  const video = getVideoByIdentifier(identifier);
  return video?.group;
};

// Función para obtener el primer video de un grupo (útil para cuando no hay video específico)
export const getFirstVideoOfGroup = (groupId: string): Source | undefined => {
  const videos = getVideosByGroup(groupId);
  return videos.length > 0 ? videos[0] : undefined;
};

// Funciones helper para datos de prueba (testVideosInformation)
export const getTestVideosByGroup = (groupId: string): Source[] => {
  return testVideosInformation.filter((video) => video.group === groupId);
};

export const getTestVideoByIdentifier = (
  identifier: string
): Source | undefined => {
  return testVideosInformation.find((video) => video.identifier === identifier);
};

export const getTestFirstVideoOfGroup = (
  groupId: string
): Source | undefined => {
  const videos = getTestVideosByGroup(groupId);
  return videos.length > 0 ? videos[0] : undefined;
};

// Función para obtener estadísticas de grupos (útil para debugging/testing)
export const getGroupStats = () => {
  const stats = [1, 2, 3, 4, 5].map((groupId) => {
    const videos = getTestVideosByGroup(groupId.toString());
    return {
      groupId: groupId.toString(),
      videoCount: videos.length,
      videoNames: videos.map((v) => v.name),
    };
  });

  return stats;
};

export const pdfInformation: Source = {
  id: uuidv4(),
  name: 'IPA_PDF',
  src: `https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/clyx0y99p000208ju9jfch2f1.pdf`,
  identifier: 'clyx0y99p000208ju9jfch2f1',
  extension: 'pdf',
  group: '0',
};
