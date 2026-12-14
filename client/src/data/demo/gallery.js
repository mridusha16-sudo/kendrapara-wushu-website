import { demoCompetitionImage, demoImage, demoMedalImage } from './common.js'

export const demoGalleryAlbums = [
  {
    id: 'demo-gallery-1',
    title: 'DEMO ONLY: Sample Album One',
    description: 'Fictional parent album for gallery navigation testing.',
    coverImage: demoImage,
    displayOrder: 1,
    visible: true,
    subAlbums: [
      {
        id: 'demo-gallery-1-sub-1',
        title: 'DEMO ONLY: Sample Sub-album One',
        description: 'Fictional sub-album description.',
        coverImage: demoImage,
        displayOrder: 1,
        visible: true,
        photos: [
          {
            id: 'demo-gallery-1-photo-1',
            caption: 'DEMO ONLY: Sample training photograph one',
            image: demoImage,
            displayOrder: 1,
            visible: true,
          },
          {
            id: 'demo-gallery-1-photo-2',
            caption: 'DEMO ONLY: Sample training photograph two',
            image: demoImage,
            displayOrder: 2,
            visible: true,
          },
          {
            id: 'demo-gallery-1-photo-hidden',
            caption: 'DEMO ONLY: Hidden sample photograph',
            image: demoImage,
            displayOrder: 3,
            visible: false,
          },
        ],
      },
      {
        id: 'demo-gallery-1-sub-2',
        title: 'DEMO ONLY: Sample Sub-album Two',
        description: 'Another fictional gallery grouping.',
        coverImage: demoCompetitionImage,
        displayOrder: 2,
        visible: true,
        photos: [
          {
            id: 'demo-gallery-1-photo-3',
            caption: 'DEMO ONLY: Sample competition photograph',
            image: demoCompetitionImage,
            displayOrder: 1,
            visible: true,
          },
        ],
      },
      {
        id: 'demo-gallery-1-sub-hidden',
        title: 'DEMO ONLY: Hidden sample sub-album',
        description: 'This fictional sub-album is hidden.',
        coverImage: demoImage,
        displayOrder: 3,
        visible: false,
        photos: [],
      },
    ],
  },
  {
    id: 'demo-gallery-2',
    title: 'DEMO ONLY: Sample Album Two',
    description: 'A second fictional parent album.',
    coverImage: demoCompetitionImage,
    displayOrder: 2,
    visible: true,
    subAlbums: [
      {
        id: 'demo-gallery-2-sub-1',
        title: 'DEMO ONLY: Sample Sub-album Three',
        description: 'Fictional photo grouping.',
        coverImage: demoCompetitionImage,
        displayOrder: 1,
        visible: true,
        photos: [
          {
            id: 'demo-gallery-2-photo-1',
            caption: 'DEMO ONLY: Sample event photograph',
            image: demoCompetitionImage,
            displayOrder: 1,
            visible: true,
          },
        ],
      },
    ],
  },
  {
    id: 'demo-gallery-3',
    title: 'DEMO ONLY: Sample Album Three',
    description: 'A third fictional parent album.',
    coverImage: demoMedalImage,
    displayOrder: 3,
    visible: true,
    subAlbums: [
      {
        id: 'demo-gallery-3-sub-1',
        title: 'DEMO ONLY: Sample Sub-album Four',
        description: 'Fictional ceremony photo grouping.',
        coverImage: demoMedalImage,
        displayOrder: 1,
        visible: true,
        photos: [
          {
            id: 'demo-gallery-3-photo-1',
            caption: 'DEMO ONLY: Sample ceremony photograph',
            image: demoMedalImage,
            displayOrder: 1,
            visible: true,
          },
        ],
      },
    ],
  },
  {
    id: 'demo-gallery-hidden',
    title: 'DEMO ONLY: Hidden sample album',
    description: 'This fictional parent album is hidden.',
    coverImage: demoImage,
    displayOrder: 4,
    visible: false,
    subAlbums: [],
  },
]
