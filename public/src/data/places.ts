export interface PanoData {
    fullWidth: number;
    fullHeight: number;
    croppedWidth: number;
    croppedHeight: number;
    croppedX: number;
    croppedY: number;
}

export interface Photo {
    src: string;
    isPhotosphere: boolean;
    caption: string;
    /** Crop of an equirectangular panorama, in the source image's pixels. */
    panoData?: PanoData;
}

export type PlaceType = 'historic_site' | 'vacation' | 'work' | 'nature';

export interface Place {
    id: string;
    name: string;
    coordinates: [number, number];
    description: string;
    visitDate: string;
    type: PlaceType;
    photos: Photo[];
}

export const places: Place[] = [
    {
        id: 'erbil-citadel',
        name: 'Erbil Citadel',
        coordinates: [44.0092, 36.1911],
        description: 'One of the oldest continuously inhabited places in the world, dating back over 6,000 years.',
        visitDate: 'October 2022 - November 2024',
        type: 'historic_site',
        photos: [
            { src: 'textures/photos/erbil_citadel_1.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_citadel_2.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_citadel_3.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_citadel_4.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_citadel_5.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_citadel_6.webp', isPhotosphere: false, caption: '' },
            {
                src: 'textures/photos/erbil_citadel_pxl_20221015_095330798.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'erbil-arab_quater',
        name: 'Erbil Arab Quarter',
        coordinates: [44.0122778, 36.1893889],
        description: '',
        visitDate: 'October 2023',
        type: 'historic_site',
        photos: [
            {
                src: 'textures/photos/erbil_arab_quarter_360_1.webp',
                isPhotosphere: true,
                caption: '360° view of Erbil Arab Quarter',
            },
            {
                src: 'textures/photos/erbil_arab_quarter_360_2.webp',
                isPhotosphere: true,
                caption: '360° view of Erbil Arab Quarter',
            },
            { src: 'textures/photos/erbil_arab_quarter_3.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_4.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_5.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_6.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_7.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_8.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_9.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_10.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_11.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_12.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_13.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_14.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_15.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_arab_quarter_16.webp', isPhotosphere: false, caption: '' },
        ],
    },
    {
        id: 'erbil-jalil-khayat-mosque',
        name: 'Erbil Jalil Khayat Mosque',
        coordinates: [44.018547, 36.201065],
        description: 'A beautiful mosque in Erbil, Iraq.',
        visitDate: 'October 2022 - November 2024',
        type: 'historic_site',
        photos: [
            { src: 'textures/photos/erbil_mosque_1.webp', isPhotosphere: false, caption: '' },
            { src: 'textures/photos/erbil_mosque_2.webp', isPhotosphere: false, caption: '' },
        ],
    },
    {
        id: 'shindokha',
        name: "Shindokha",
        coordinates: [42.960278, 36.852778],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "August 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/shindokha_img_20180813_061945.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'sham-brikla',
        name: "Sham Brikla",
        coordinates: [42.735833, 36.783889],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "August 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/sham_brikla_img_20180816_085101.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'mam-shvan',
        name: "Mam Shvan",
        coordinates: [42.747469, 36.791471],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "August 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/mam_shvan_img_20180816_090143.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/mam_shvan_img_20180826_052720.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'semel-1',
        name: "Semel",
        coordinates: [42.703381, 36.798917],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "August 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/semel_area_img_20180826_080250.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/semel_area_pano_20180826_114353.webp',
                isPhotosphere: true,
                caption: "",
                panoData: {
                    fullWidth: 13818,
                    fullHeight: 6910,
                    croppedWidth: 13818,
                    croppedHeight: 2316,
                    croppedX: 0,
                    croppedY: 2065,
                },
            },
        ],
    },
    {
        id: 'zinan',
        name: "Zinan",
        coordinates: [42.775556, 36.77],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "August 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/zinan_img_20180829_073258.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/zinan_img_20180829_054755.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/zinan_img_20180829_122625.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'badliya',
        name: "Badliya",
        coordinates: [42.73378, 36.850445],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/badliya_img_20180901_053118.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'kelek-hamo',
        name: "Kelek Hamo",
        coordinates: [42.709722, 36.820556],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kelek_hamo_img_20180901_124401.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'jubaniye',
        name: "Jubaniye",
        coordinates: [42.590968, 36.817565],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/jubaniye_img_20180904_061310.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/jubaniye_img_20180904_061626.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/jubaniye_img_20180904_061733.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'jubaniye-2',
        name: "Jubaniye Ridge",
        coordinates: [42.580299, 36.831356],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/jubaniye_2_img_20180908_064145.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/jubaniye_2_img_20180908_060306.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'batel-1',
        name: "Batel",
        coordinates: [42.56385, 36.85088],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/batel_area_img_20180909_061928.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/batel_area_img-20180909-wa0032.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/batel_area_img_20180909_060653.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/batel_area_img_20180909_061332.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/batel_area_img_20180909_071152.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'khanke',
        name: "Khanke",
        coordinates: [42.720432, 36.78484],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/khanke_img_20180915_121103.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'avzrek',
        name: "Avzrek",
        coordinates: [42.629576, 36.943544],
        description: "Near Avzrek, in Duhok Governorate.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/avzrek_img_20180917_055944.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/avzrek_img_20180917_083141.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'avzrek-miri',
        name: "Avzrek Miri",
        coordinates: [42.610439, 36.959933],
        description: "Open steppe near Semel, in Duhok Governorate.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/avzrek_miri_360.webp',
                isPhotosphere: true,
                caption: "360\u00b0 view of Avzrek Miri",
                panoData: {
                    fullWidth: 9573,
                    fullHeight: 4785,
                    croppedWidth: 9573,
                    croppedHeight: 3342,
                    croppedX: 0,
                    croppedY: 1438,
                },
            },
            {
                src: 'textures/photos/avzrek_miri_img_20180917_090104.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/avzrek_miri_img_20180917_090252.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/avzrek_miri_img_20180917_093613.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'batel-2',
        name: "Batel West",
        coordinates: [42.531389, 36.8575],
        description: "Duhok Governorate, Kurdistan Region of Iraq.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/batel_area_2_img_20180922_103104.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'khirbet-qinyat-khazir',
        name: "Khirbet Qinyat Khazir",
        coordinates: [42.624608, 36.888586],
        description: "A wooded wadi near Semel, in Duhok Governorate.",
        visitDate: "September 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/khirbet_qinyat_khazir_360.webp',
                isPhotosphere: true,
                caption: "360\u00b0 view of Khirbet Qinyat Khazir",
                panoData: {
                    fullWidth: 13686,
                    fullHeight: 6842,
                    croppedWidth: 13686,
                    croppedHeight: 2338,
                    croppedX: 0,
                    croppedY: 1978,
                },
            },
            {
                src: 'textures/photos/khirbet_qinyat_khazir_img_20180923_104417.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/khirbet_qinyat_khazir_img_20180923_102718.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'asiye',
        name: "Asiye",
        coordinates: [42.7029, 37.020065],
        description: "Asiye, north of Batel in Duhok Governorate.",
        visitDate: "October 2018",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/asiye_img_20181004_072044.webp',
                isPhotosphere: false,
                caption: "",
            },
            {
                src: 'textures/photos/asiye_img_20181004_073043.webp',
                isPhotosphere: false,
                caption: "",
            },
        ],
    },
    {
        id: 'mergi',
        name: "Mergi",
        coordinates: [43.442756, 36.490167],
        description: "Mergi, Bashiqa Subdistrict, Mosul District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/mergi_pxl_20221016_132006683.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/mergi_pxl_20221016_135448579.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'mergi-2',
        name: "Mergi Overlook",
        coordinates: [43.442522, 36.490608],
        description: "Mergi, Bashiqa Subdistrict, Mosul District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/mergi_2_pxl_20221016_134343513.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'lalish',
        name: "Lalish",
        coordinates: [43.303183, 36.771563],
        description: "Lalish, Atrush Subdistrict, Al-Shikhan District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/lalish_pxl_20221017_092548117.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/lalish_pxl_20221017_093408169.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'lalish-2',
        name: "Lalish Road",
        coordinates: [43.317064, 36.773867],
        description: "Lalish, Atrush Subdistrict, Al-Shikhan District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/lalish_2_pxl_20221017_093131384.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'birumarah',
        name: "Birumarah",
        coordinates: [42.990817, 36.910508],
        description: "Birumarah, Zawita Subdistrict, Duhok District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/birumarah_pxl_20221017_123933298.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'shakhke-quarter',
        name: "Shakhke, Duhok",
        coordinates: [43.004597, 36.872258],
        description: "Shakhke Quarter, Duhok, Duhok Central Subdistrict.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/shakhke_quarter_pxl_20221017_141037022.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'kalaka',
        name: "Kalaka",
        coordinates: [43.654289, 37.054767],
        description: "kalaka, Diraluk Subdistrict, Amadiya District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kalaka_pxl_20221018_130147256.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'deraluk',
        name: "Deraluk",
        coordinates: [43.640825, 37.066933],
        description: "Devera Niheliya, deraluk, Diraluk Subdistrict.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/deraluk_pxl_20221018_131550584.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'deraluk-2',
        name: "Deraluk Viewpoint",
        coordinates: [43.658442, 37.075144],
        description: "Devera Niheliya, deraluk, Diraluk Subdistrict.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/deraluk_2_pxl_20221018_140118114.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'bozan',
        name: "Bozan",
        coordinates: [43.097006, 36.73821],
        description: "Bozan, Alqosh Subdistrict, Tel Kaif District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/bozan_pxl_20221019_111619716.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/bozan_pxl_20221019_111739616.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/bozan_pxl_20221019_112307344.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/bozan_pxl_20221019_120338616.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'bozan-2',
        name: "Bozan Village",
        coordinates: [43.096518, 36.739856],
        description: "Bozan, Alqosh Subdistrict, Tel Kaif District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/bozan_2_pxl_20221019_121102427.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/bozan_2_pxl_20221019_121425422.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'bozan-3',
        name: "Bozan North",
        coordinates: [43.115542, 36.749136],
        description: "Bozan, Alqosh Subdistrict, Tel Kaif District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/bozan_3_pxl_20221019_130153310.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'afarmah',
        name: "Afarmah",
        coordinates: [42.693531, 37.137044],
        description: "Afarmah, Zakho Central Subdistrict, Zakho District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/afarmah_pxl_20221020_131242906.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sarmaya',
        name: "Sarmaya",
        coordinates: [43.895278, 36.759131],
        description: "\u0633\u0627\u0631\u0645\u0627\u06cc \u062e\u0648\u0627\u0631\u0648\u0648, Akre Central Subdistrict, Akre District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/place_202210_15_pxl_20221021_102217355.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sarmaya-lower',
        name: "Sarmaya Lower",
        coordinates: [43.894472, 36.759908],
        description: "\u0633\u0627\u0631\u0645\u0627\u06cc \u062e\u0648\u0627\u0631\u0648\u0648, Akre Central Subdistrict, Akre District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/place_202210_16_pxl_20221021_102528985.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sarmaya-ridge',
        name: "Sarmaya Ridge",
        coordinates: [43.895722, 36.761714],
        description: "\u0633\u0627\u0631\u0645\u0627\u06cc \u062e\u0648\u0627\u0631\u0648\u0648, Akre Central Subdistrict, Akre District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/place_202210_17_pxl_20221021_110437471.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sarmaya-upper',
        name: "Sarmaya Upper",
        coordinates: [43.89548, 36.762855],
        description: "\u0633\u0627\u0631\u0645\u0627\u06cc \u062e\u0648\u0627\u0631\u0648\u0648, Akre Central Subdistrict, Akre District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/place_202210_18_pxl_20221021_111048669.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/place_202210_18_pxl_20221021_111303714.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/place_202210_18_pxl_20221021_115402531.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'kawlokan-east',
        name: "Kawlokan East",
        coordinates: [44.535181, 36.623192],
        description: "Kawlukan, Rawanduz Central Subdistrict, Rawanduz District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kawlukan_pxl_20221022_123801490.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sabirawa',
        name: "Sabirawa",
        coordinates: [44.327125, 36.391789],
        description: "Sabirawa, Shaqlawa Central Subdistrict, Shaqlawa District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/sabirawa_pxl_20221023_100845320.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sabirawa-2',
        name: "Sabirawa Hills",
        coordinates: [44.313953, 36.406078],
        description: "Sabirawa, Shaqlawa Central Subdistrict, Shaqlawa District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/sabirawa_2_pxl_20221023_102032513.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'zerandol',
        name: "Zerandol",
        coordinates: [44.974189, 35.947611],
        description: "Zerandol, Dokan Central Subdistrict, Dokan District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/zerandol_pxl_20221023_133733961.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'kani-askan',
        name: "Kani Askan",
        coordinates: [45.437383, 35.556125],
        description: "\u06a9\u0627\u0646\u06cc \u0626\u0627\u0633\u06a9\u0627\u0646, Sulaymaniyah, Bakrajo subdistrict.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/place_202210_23_pxl_20221024_084920407.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sartka',
        name: "Sartka",
        coordinates: [44.970625, 35.906247],
        description: "Sartka, Dokan Central Subdistrict, Dokan District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/sartka_pxl_20221025_093120676.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'sartka-2',
        name: "Sartka Village",
        coordinates: [44.97262, 35.905956],
        description: "Sartka, Dokan Central Subdistrict, Dokan District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/sartka_2_pxl_20221025_093913763.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/sartka_2_pxl_20221025_094112742.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/sartka_2_pxl_20221025_095041836.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/sartka_2_pxl_20221025_100733470.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'kafroshi',
        name: "Kafroshi",
        coordinates: [44.628847, 36.085017],
        description: "Kafroshi, Koy Sinjaq Central Subdistrict, Koy Sinjaq District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kafroshi_pxl_20221025_120331184.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'fidralli',
        name: "Fidralli",
        coordinates: [44.622764, 36.083603],
        description: "fidralli, Koy Sinjaq Central Subdistrict, Koy Sinjaq District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/fidralli_pxl_20221025_124000739.webp',
                isPhotosphere: false,
                caption: '',
            },
            {
                src: 'textures/photos/fidralli_pxl_20221025_124134374.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'topzawa',
        name: "Topzawa",
        coordinates: [44.588967, 36.076481],
        description: "Topzawa, Koy Sinjaq Central Subdistrict, Koy Sinjaq District.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/topzawa_pxl_20221025_131428889.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'near-zakho',
        name: "Near Zakho",
        coordinates: [42.665856, 37.178761],
        description: "Zakho Central Subdistrict, Zakho District, Duhok Governorate.",
        visitDate: "October 2022",
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/zakho_central_subdistrict_pxl_20221026_154349549.webp',
                isPhotosphere: false,
                caption: '',
            },
        ],
    },
    {
        id: 'kawlokan-canyon',
        name: 'Kawlokan Canyon',
        coordinates: [44.527317, 36.617717],
        description: 'The canyon floor at Kawlokan, in the Rawanduz district.',
        visitDate: 'October 2022',
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kawlokan_canyon_360.webp',
                isPhotosphere: true,
                caption: 'Panorama of the Kawlokan canyon',
                panoData: {
                    fullWidth: 8252,
                    fullHeight: 4126,
                    croppedWidth: 3906,
                    croppedHeight: 1622,
                    croppedX: 0,
                    croppedY: 1101,
                },
            },
        ],
    },
    {
        id: 'kawlokan',
        name: 'Kawlokan',
        coordinates: [44.523997, 36.616439],
        description: 'The canyon rim at Kawlokan, in the Rawanduz district.',
        visitDate: 'November 2024',
        type: 'nature',
        photos: [
            {
                src: 'textures/photos/kawlokan_rim_360.webp',
                isPhotosphere: true,
                caption: 'Panorama from the Kawlokan rim',
                panoData: {
                    fullWidth: 8170,
                    fullHeight: 4085,
                    croppedWidth: 4916,
                    croppedHeight: 1592,
                    croppedX: 0,
                    croppedY: 1416,
                },
            },
            {
                src: 'textures/photos/kawlokan_rim_photosphere.webp',
                isPhotosphere: true,
                caption: 'Photosphere from the Kawlokan rim',
                panoData: {
                    fullWidth: 14486,
                    fullHeight: 7243,
                    croppedWidth: 9984,
                    croppedHeight: 4058,
                    croppedX: 2220,
                    croppedY: 2516,
                },
            },
        ],
    },
];
