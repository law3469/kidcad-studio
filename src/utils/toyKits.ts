import { ToyKitId, ToyPartKind } from '../types/scene';

export interface ToySocketDef {
  socketId: string;
  label: string;
  partKind: ToyPartKind;
  defaultColor: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  required?: boolean;
}

export interface ToyKitDef {
  id: ToyKitId;
  name: string;
  tagline: string;
  emoji: string;
  sockets: ToySocketDef[];
}

export const TOY_KITS: ToyKitDef[] = [
  {
    id: 'car',
    name: 'Zoom Racer',
    tagline: 'Chassis, wheels, cabin & turbo spoiler!',
    emoji: '🏎️',
    sockets: [
      {
        socketId: 'car_chassis',
        label: 'Body',
        partKind: 'car_chassis',
        defaultColor: '#E63946',
        position: [0, 7, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        required: true,
      },
      {
        socketId: 'car_cabin',
        label: 'Cabin',
        partKind: 'car_cabin',
        defaultColor: '#2B7DE9',
        position: [0, 14.5, -2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'car_wheel_fl',
        label: 'Front-L Wheel',
        partKind: 'car_wheel',
        defaultColor: '#212529',
        position: [-12.5, 5.5, 11],
        rotation: [0, 0, Math.PI / 2],
        scale: [1, 1, 1],
      },
      {
        socketId: 'car_wheel_fr',
        label: 'Front-R Wheel',
        partKind: 'car_wheel',
        defaultColor: '#212529',
        position: [12.5, 5.5, 11],
        rotation: [0, 0, Math.PI / 2],
        scale: [1, 1, 1],
      },
      {
        socketId: 'car_wheel_bl',
        label: 'Back-L Wheel',
        partKind: 'car_wheel',
        defaultColor: '#212529',
        position: [-12.5, 5.5, -11],
        rotation: [0, 0, Math.PI / 2],
        scale: [1, 1, 1],
      },
      {
        socketId: 'car_wheel_br',
        label: 'Back-R Wheel',
        partKind: 'car_wheel',
        defaultColor: '#212529',
        position: [12.5, 5.5, -11],
        rotation: [0, 0, Math.PI / 2],
        scale: [1, 1, 1],
      },
      {
        socketId: 'car_spoiler',
        label: 'Spoiler',
        partKind: 'car_spoiler',
        defaultColor: '#FCBF49',
        position: [0, 16, -16],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    ],
  },
  {
    id: 'buddy',
    name: 'Block Buddy',
    tagline: 'Snap-together hero with hat & arms!',
    emoji: '🤖',
    sockets: [
      {
        socketId: 'buddy_leg_l',
        label: 'Left Leg',
        partKind: 'buddy_leg',
        defaultColor: '#2B7DE9',
        position: [-5, 6, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'buddy_leg_r',
        label: 'Right Leg',
        partKind: 'buddy_leg',
        defaultColor: '#2B7DE9',
        position: [5, 6, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'buddy_torso',
        label: 'Torso',
        partKind: 'buddy_torso',
        defaultColor: '#2A9D8F',
        position: [0, 20, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        required: true,
      },
      {
        socketId: 'buddy_head',
        label: 'Head',
        partKind: 'buddy_head',
        defaultColor: '#FCBF49',
        position: [0, 35, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'buddy_arm_l',
        label: 'Left Arm',
        partKind: 'buddy_arm',
        defaultColor: '#F77F00',
        position: [-12.5, 22, 0],
        rotation: [0, 0, 0.25],
        scale: [1, 1, 1],
      },
      {
        socketId: 'buddy_arm_r',
        label: 'Right Arm',
        partKind: 'buddy_arm',
        defaultColor: '#F77F00',
        position: [12.5, 22, 0],
        rotation: [0, 0, -0.25],
        scale: [1, 1, 1],
      },
      {
        socketId: 'buddy_hat',
        label: 'Party Hat',
        partKind: 'buddy_hat',
        defaultColor: '#E63946',
        position: [0, 45, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    ],
  },
  {
    id: 'rocket',
    name: 'Star Hopper',
    tagline: 'Blast off with fins, nosecone & window!',
    emoji: '🚀',
    sockets: [
      {
        socketId: 'rocket_body',
        label: 'Rocket Body',
        partKind: 'rocket_body',
        defaultColor: '#F8F9FA',
        position: [0, 20, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        required: true,
      },
      {
        socketId: 'rocket_nose',
        label: 'Nosecone',
        partKind: 'rocket_nose',
        defaultColor: '#E63946',
        position: [0, 40, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'rocket_fin_1',
        label: 'Fin Front',
        partKind: 'rocket_fin',
        defaultColor: '#E63946',
        position: [0, 9, 11],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'rocket_fin_2',
        label: 'Fin Left',
        partKind: 'rocket_fin',
        defaultColor: '#E63946',
        position: [-9.5, 9, -5.5],
        rotation: [0, (Math.PI * 2) / 3, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'rocket_fin_3',
        label: 'Fin Right',
        partKind: 'rocket_fin',
        defaultColor: '#E63946',
        position: [9.5, 9, -5.5],
        rotation: [0, -(Math.PI * 2) / 3, 0],
        scale: [1, 1, 1],
      },
      {
        socketId: 'rocket_window',
        label: 'Porthole',
        partKind: 'rocket_window',
        defaultColor: '#2B7DE9',
        position: [0, 24, 9.2],
        rotation: [Math.PI / 2, 0, 0],
        scale: [1, 1, 1],
      },
    ],
  },
];
