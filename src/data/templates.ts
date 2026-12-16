import type {
  CameraData,
  ChecklistCategory,
  ChecklistItem,
  Project,
  ShotTemplateType,
} from '../types/vfx';

export interface TemplateItemDef {
  key: string;
  category: ChecklistCategory;
  title: string;
  subtitle: string;
  critical: boolean;
}

export const ALL_TEMPLATE_ITEMS: TemplateItemDef[] = [
  // 1. Lighting, HDRI & Color Ref
  {
    key: 'chrome_gray_balls',
    category: 'lighting',
    title: 'Chrome & 18% Gray Spheres',
    subtitle: 'Shoot at subject position in exact hero lighting, clear of crew reflections.',
    critical: true,
  },
  {
    key: 'macbeth_chart',
    category: 'lighting',
    title: 'Macbeth / ColorChecker Chart',
    subtitle: 'Hold flat to key light, neutral exposure, zero specular glare.',
    critical: true,
  },
  {
    key: 'hdri_capture',
    category: 'lighting',
    title: '360° Bracketed HDRI Capture',
    subtitle: '7–9 EV brackets in RAW at lens/subject height; log key-light angle & card #.',
    critical: true,
  },
  {
    key: 'lighting_notes',
    category: 'lighting',
    title: 'Lighting & Practicals Notes',
    subtitle: 'Log key/fill kelvin, fixture heights, ND gels, and atmospheric haze/smoke level.',
    critical: false,
  },

  // 2. Plates, Camera & Matchmove
  {
    key: 'clean_plate',
    category: 'plates',
    title: 'Clean Plate Captured',
    subtitle: 'Empty locked-off / motion-control pass for paint, wire, rig, or crew removal.',
    critical: true,
  },
  {
    key: 'camera_telemetry',
    category: 'plates',
    title: 'Camera & Lens Telemetry Logged',
    subtitle: 'Confirm body, sensor mode, lens, focal length, T-stop, shutter, FPS, height, tilt, focus distance.',
    critical: true,
  },
  {
    key: 'lens_grid',
    category: 'plates',
    title: 'Lens Distortion Grid',
    subtitle: 'Shoot checkerboard grid at matching focal length, aperture, and focus distance.',
    critical: false,
  },
  {
    key: 'tracking_markers',
    category: 'plates',
    title: 'Tracking Markers Placed & Measured',
    subtitle: 'High-contrast markers with non-occluding edges; record spacing for matchmove.',
    critical: false,
  },
  {
    key: 'witness_cams',
    category: 'plates',
    title: 'Witness Camera(s) Rolling & Synced',
    subtitle: 'Verify witness angles, frame rate, and timecode/clap sync.',
    critical: false,
  },

  // 3. Subject Reference (All Angles)
  {
    key: 'subject_ortho',
    category: 'subject_ref',
    title: 'Orthographic Subject Stills (Front / Back / L / R)',
    subtitle: 'Full-body/object neutral stance photos from all 4 cardinal sides plus top-down if applicable.',
    critical: true,
  },
  {
    key: 'subject_360_orbit',
    category: 'subject_ref',
    title: '360° All-Angle Subject Orbit Stills',
    subtitle: 'Overlapping stills every 15–20° at eye, high (45°), and low angles for look-dev / projection.',
    critical: true,
  },
  {
    key: 'subject_macro',
    category: 'subject_ref',
    title: 'Macro Texture & Material Close-Ups',
    subtitle: 'Detail photos of skin, wardrobe weave, logos, scratches, roughness, and translucency.',
    critical: false,
  },
  {
    key: 'subject_continuity',
    category: 'subject_ref',
    title: 'Costume, Prop & Makeup Continuity Stills',
    subtitle: 'Flat even lighting + hero set lighting reference for post continuity.',
    critical: false,
  },
  {
    key: 'subject_scale',
    category: 'subject_ref',
    title: 'Subject Scale Reference Shot',
    subtitle: 'Photo with scale bar / tape measure or logged height in frame.',
    critical: false,
  },

  // 4. 3DGS Video & Photogrammetry
  {
    key: '3dgs_subject_orbit',
    category: 'capture_3dgs',
    title: '3DGS Subject Orbital Video Passes',
    subtitle: '3 full 360° loops (low, eye-level, high elevation) around subject; slow steady motion.',
    critical: true,
  },
  {
    key: '3dgs_env_walkthrough',
    category: 'capture_3dgs',
    title: '3DGS Set / Environment Walk-Through Video',
    subtitle: 'Inward & outward figure-8 sweeps covering floor, walls, corners, and ceiling.',
    critical: true,
  },
  {
    key: '3dgs_locked_settings',
    category: 'capture_3dgs',
    title: 'Exposure, White Balance & Focus LOCKED',
    subtitle: 'Manual exposure/WB/focus locked throughout 3DGS capture (no auto-flicker or breathing).',
    critical: true,
  },
  {
    key: '3dgs_fast_shutter',
    category: 'capture_3dgs',
    title: 'Fast Shutter / Crisp Frames Verified',
    subtitle: '1/120s+ (45°–90° shutter) to eliminate motion blur for sharp Gaussian splat reconstruction.',
    critical: false,
  },
  {
    key: '3dgs_scale_lidar',
    category: 'capture_3dgs',
    title: 'Set Measurements / LiDAR / Scale Bars',
    subtitle: 'Laser disto measurements between 3+ fixed landmarks or LiDAR scan for 1:1 world scale.',
    critical: false,
  },
  {
    key: '3dgs_clean_overlap',
    category: 'capture_3dgs',
    title: 'Clean Frame Overlap Check',
    subtitle: 'Verify no moving crew, boom shadows, or reflective strobes contaminating 3DGS passes.',
    critical: false,
  },

  // 5. Post-Production Turnover & DIT
  {
    key: 'post_slate_cards',
    category: 'post_handoff',
    title: 'Slate, Roll & Media Card Numbers Logged',
    subtitle: 'Record A/B-Cam rolls, HDRI card #, Reference Stills card #, and 3DGS video card #.',
    critical: true,
  },
  {
    key: 'post_dit_offload',
    category: 'post_handoff',
    title: 'DIT Offload & Checksum Verified',
    subtitle: 'Confirm all HDRIs, subject stills, lens grids, and 3DGS videos are backed up before wipe.',
    critical: false,
  },
  {
    key: 'post_chroma_check',
    category: 'post_handoff',
    title: 'Keying / Chroma Screen Check',
    subtitle: 'Even illumination, minimal spill, no creases/shadows behind hero edges (mark N/A if none).',
    critical: false,
  },
  {
    key: 'post_lookdev_brief',
    category: 'post_handoff',
    title: 'Post-Production Look-Dev & Issues Brief',
    subtitle: 'Log creative intent, known set problems (flare, reflections, wardrobe shift), and comp notes.',
    critical: false,
  },
];

export interface ShotTemplatePreset {
  id: ShotTemplateType;
  label: string;
  description: string;
  itemKeys: string[];
}

export const SHOT_TEMPLATE_PRESETS: ShotTemplatePreset[] = [
  {
    id: 'full_vfx_3dgs',
    label: 'Full VFX + 3DGS + Subject',
    description: 'Complete on-set & post-production checklist (all 24 checks).',
    itemKeys: ALL_TEMPLATE_ITEMS.map((i) => i.key),
  },
  {
    id: 'capture_3dgs_asset',
    label: '3DGS & Asset Capture',
    description: 'Lighting/HDRI, All-Angle Subject Stills, 3DGS Video Passes & DIT.',
    itemKeys: [
      'chrome_gray_balls',
      'macbeth_chart',
      'hdri_capture',
      'subject_ortho',
      'subject_360_orbit',
      'subject_macro',
      'subject_scale',
      '3dgs_subject_orbit',
      '3dgs_env_walkthrough',
      '3dgs_locked_settings',
      '3dgs_fast_shutter',
      '3dgs_scale_lidar',
      '3dgs_clean_overlap',
      'post_slate_cards',
      'post_dit_offload',
      'post_lookdev_brief',
    ],
  },
  {
    id: 'standard_vfx_plate',
    label: 'Standard VFX Plate',
    description: 'HDRI, Balls, Chart, Clean Plate, Camera Data, Lens Grid & Subject Ref.',
    itemKeys: [
      'chrome_gray_balls',
      'macbeth_chart',
      'hdri_capture',
      'lighting_notes',
      'clean_plate',
      'camera_telemetry',
      'lens_grid',
      'tracking_markers',
      'witness_cams',
      'subject_ortho',
      'subject_continuity',
      'post_slate_cards',
      'post_dit_offload',
      'post_chroma_check',
      'post_lookdev_brief',
    ],
  },
  {
    id: 'clean_plate_paint',
    label: 'Clean Plate / Rig Removal',
    description: 'Fast checklist for paint-out, wire removal, and camera telemetry.',
    itemKeys: [
      'clean_plate',
      'camera_telemetry',
      'lens_grid',
      'tracking_markers',
      'post_slate_cards',
      'post_lookdev_brief',
    ],
  },
];

export const EMPTY_CAMERA_DATA: CameraData = {
  cameraBody: '',
  sensorMode: '',
  lensModel: '',
  focalLengthMm: '',
  tStop: '',
  shutterAngle: '180°',
  fps: '24',
  iso: '800',
  whiteBalanceK: '5600',
  ndFilter: 'None',
  focusDistance: '',
  cameraHeight: '',
  tiltDegrees: '0°',
  rollDegrees: '0°',
  distanceToSubject: '',
  rigType: 'Tripod',
  lutApplied: 'LogC4 / Rec709 Preview',
};

export const VFX_TAG_OPTIONS = [
  '3DGS',
  'HDRI',
  'CG Creature',
  'Set Ext',
  'Clean Plate',
  'Chroma Key',
  'Matchmove',
  'Rig Removal',
  'Look-Dev',
];

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createChecklistItemFromDef(def: TemplateItemDef): ChecklistItem {
  return {
    id: makeId('chk'),
    category: def.category,
    title: def.title,
    subtitle: def.subtitle,
    checked: false,
    critical: def.critical,
    notApplicable: false,
    note: '',
  };
}

export function createChecklistFromCategories(
  categories: ChecklistCategory[]
): ChecklistItem[] {
  const allowed = new Set(categories);
  return ALL_TEMPLATE_ITEMS.filter((item) => allowed.has(item.category)).map(
    createChecklistItemFromDef
  );
}

export function createChecklistFromTemplate(template: ShotTemplateType): ChecklistItem[] {
  const preset =
    SHOT_TEMPLATE_PRESETS.find((p) => p.id === template) || SHOT_TEMPLATE_PRESETS[0];
  const allowed = new Set(preset.itemKeys);

  return ALL_TEMPLATE_ITEMS.filter((item) => allowed.has(item.key)).map(
    createChecklistItemFromDef
  );
}

export function createDemoProject(): Project {
  const now = new Date().toISOString();
  const sh010Checklist = createChecklistFromTemplate('full_vfx_3dgs').map((item, idx) => {
    if (idx === 0 || idx === 1 || idx === 4 || idx === 5) {
      return {
        ...item,
        checked: true,
        checkedAt: now,
        note: idx === 0 ? 'Shot at hero mark, A-Cam 35mm' : item.note,
      };
    }
    return item;
  });

  const sh020Checklist = createChecklistFromTemplate('capture_3dgs_asset').map((item, idx) => {
    if (idx < 3) {
      return { ...item, checked: true, checkedAt: now };
    }
    return item;
  });

  const sh030Checklist = createChecklistFromTemplate('clean_plate_paint').map((item) => ({
    ...item,
    checked: true,
    checkedAt: now,
  }));

  return {
    id: 'proj_demo_aether',
    name: 'Project AETHER — Unit 1',
    productionCode: 'AETH-2026',
    director: 'M. Vance',
    vfxSupervisor: 'D. Chen',
    shootDate: new Date().toISOString().slice(0, 10),
    location: 'Stage 4 / Rooftop Exterior',
    notes: 'Hero sci-fi sequence. All 3DGS passes require locked 5600K WB and 1/120s+ shutter.',
    updatedAt: now,
    scenes: [
      {
        id: 'sc_12a',
        sceneNumber: '12A',
        title: 'Rooftop Portal Activation',
        intExt: 'EXT',
        timeOfDay: 'DUSK',
        location: 'Downtown Helipad',
        notes: 'Blue-hour sky replacement + CG portal + hero actor relight.',
        shots: [
          {
            id: 'sh_12a_010',
            shotCode: 'SH 010',
            description: 'Wide establishing push-in on hero facing portal rig.',
            vfxTags: ['HDRI', '3DGS', 'Set Ext', 'Matchmove'],
            status: 'shooting',
            slateNumber: '12A-1',
            takesCount: 4,
            templateType: 'full_vfx_3dgs',
            cameraData: {
              ...EMPTY_CAMERA_DATA,
              cameraBody: 'ARRI Alexa 35',
              sensorMode: '4.6K Open Gate',
              lensModel: 'Cooke Anamorphic/i SF',
              focalLengthMm: '35',
              tStop: 'T2.8',
              shutterAngle: '180°',
              fps: '24',
              iso: '800',
              whiteBalanceK: '5600',
              ndFilter: 'ND 0.6',
              focusDistance: '14 ft',
              cameraHeight: '5 ft 2 in',
              tiltDegrees: '+4°',
              rollDegrees: '0°',
              distanceToSubject: '14 ft',
              rigType: 'Steadicam',
              lutApplied: 'ARRI LogC4 -> ShowLUT_v3',
            },
            checklist: sh010Checklist,
            media: [],
            notes: 'Wind picking up on rooftop; watch C-stand flags.',
            postNotes:
              'Need clean plate of helipad edge before sunset. 3DGS walk-through needed for portal floor reflections.',
            updatedAt: now,
          },
          {
            id: 'sh_12a_020',
            shotCode: 'SH 020',
            description: 'Hero actor 360° look-dev & 3DGS capture in costume.',
            vfxTags: ['3DGS', 'Look-Dev', 'HDRI'],
            status: 'prep',
            slateNumber: '12A-REF',
            takesCount: 1,
            templateType: 'capture_3dgs_asset',
            cameraData: {
              ...EMPTY_CAMERA_DATA,
              cameraBody: 'Sony FX3 (3DGS Unit)',
              sensorMode: 'Full Frame 4K',
              lensModel: 'Sony GM 24mm f/1.4',
              focalLengthMm: '24',
              tStop: 'T4.0',
              shutterAngle: '45°',
              fps: '24',
              iso: '640',
              whiteBalanceK: '5600',
              ndFilter: 'None',
              focusDistance: '6 ft (Locked)',
              cameraHeight: '4 ft 8 in',
              tiltDegrees: '0°',
              rollDegrees: '0°',
              distanceToSubject: '6 ft',
              rigType: 'Handheld Gimbal',
              lutApplied: 'S-Log3',
            },
            checklist: sh020Checklist,
            media: [],
            notes: 'Keep actor still during 3 orbital loops.',
            postNotes: 'Deliver 3DGS video + 48 RAW orthographic stills to asset team.',
            updatedAt: now,
          },
        ],
      },
      {
        id: 'sc_04',
        sceneNumber: '04',
        title: 'Containment Lab — Wire Removal',
        intExt: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Stage 4',
        notes: 'Stunt rig + practical LED tubes.',
        shots: [
          {
            id: 'sh_04_030',
            shotCode: 'SH 030',
            description: 'Locked-off stunt wire pull across lab table.',
            vfxTags: ['Clean Plate', 'Rig Removal'],
            status: 'wrapped',
            slateNumber: '04-3',
            takesCount: 6,
            templateType: 'clean_plate_paint',
            cameraData: {
              ...EMPTY_CAMERA_DATA,
              cameraBody: 'ARRI Alexa 35',
              sensorMode: '4.6K Open Gate',
              lensModel: 'Zeiss Supreme Prime',
              focalLengthMm: '50',
              tStop: 'T2.0',
              shutterAngle: '180°',
              fps: '48',
              iso: '800',
              whiteBalanceK: '4300',
              ndFilter: 'None',
              focusDistance: '10 ft',
              cameraHeight: '4 ft 6 in',
              tiltDegrees: '-2°',
              rollDegrees: '0°',
              distanceToSubject: '10 ft',
              rigType: 'Tripod',
              lutApplied: 'ARRI LogC4 -> ShowLUT_v3',
            },
            checklist: sh030Checklist,
            media: [],
            notes: 'Clean plate rolled immediately after Take 6.',
            postNotes: 'Paint out ceilingrigging & safety mat on frame left.',
            updatedAt: now,
          },
        ],
      },
    ],
  };
}
