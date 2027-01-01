// Colour ramps, dark to light. Edit these to recolour the whole game, then run `npm run art`.
import { defMat } from './core.ts';

// people
defMat('skinDeep', '2a1414 4a241c 733a28 9a5638 c07a50 e0a070');
defMat('skinWarm', '3a1a16 653022 8f4a30 b86a44 dc9262 f6bd8a');
defMat('skinFair', '4a2220 7c3c30 b0604a d88a68 f2b48e ffdcb8');
defMat('skinPale', '3c2c38 6a5058 98787a c4a29a e2c8b8 f8e8d8');
defMat('hairBlack', '08090c 12131a 1e2029 2e313d 454a59', { hi: 0.95 });
defMat('hairCoil', '0b0707 1a1111 2e2020 4a332d 6b4c40', { hi: 0.95 });
defMat('hairBrown', '1a0f0c 2e1a14 47291c 653c26 875636');
defMat('hairWhite', '4a4456 7c768a aaa6b4 d2d0d6 f0eee8 ffffff');
defMat('hairGrey', '34323c 5a5862 86848c aeacb0 d0cecc f0ece2');
defMat('hairRed', '4a130a 7e240e b03e14 d85e1e f0852e ffb256');
defMat('hairDark', '140c10 261619 3c2324 573530 74493a');
defMat('eye', '0a0a0e 0a0a0e');
defMat('eyeWhite', 'cfc6b8 f4ecdc');
defMat('lip', '5a2420 84382e');

// metal, leather, wood
defMat('steel', '10141b 232b36 3d4855 616e7a 8f9b9f c4c8bf f4eedb', { metal: 0.8 });
defMat('bronze', '1c0f08 41240f 6d4119 9c6526 c98f3c ebbd62 fff0b0', { metal: 0.75 });
defMat('brass', '20140a 4b2f10 7c521b b07c2b d9a743 f4d172 fff6c4', { metal: 0.85 });
defMat('verdigris', '0c1f1e 173a37 24574f 3a7a6a 5fa287 98cdaa d9f0cf', { metal: 0.5 });
defMat('iron', '0b0d12 171b22 272d36 3c444e 5a636b 858b8c', { metal: 0.6 });
defMat('leather', '140b0a 2b1814 46291e 663e2a 895a3a ab7c52');
defMat('leatherDark', '0d0809 1c1213 2f1f1d 46302a 5f453a');
defMat('bow', '2a120a 54270f 8a4a1e bd7634 e8a656 ffd88c');
defMat('wood', '180d0a 311a11 50301c 74492a 9a693d c18f58');
defMat('woodDark', '0f090a 1f1312 34211b 4d3427 694a36');
defMat('bark', '120d0c 251a16 3b2b22 564032 725a45 91785c');
defMat('rope', '3a0a0c 6a1214 9e1f1e cc3a2c ec6444 ff9a6e');
defMat('gold', '3a1f08 6e4210 a56c1c d59a34 f6c960 fff0ac', { metal: 0.6 });

// cloth
defMat('red', '2c080d 551016 861c20 b9312c dd5440 f68a66');
defMat('redDark', '1e070b 3a0d13 5c161a 822423 a53a30');
defMat('green', '0e160c 1c2b14 2f451e 476429 658537 8ca552');
defMat('greenDark', '0a100a 141f12 22331b 344b25 4b6632');
defMat('ochre', '2a1407 542c0c 864b13 b8721f de9c35 f8c868');
defMat('purple', '110c22 21193e 342759 4d3a80 6f57a6 9d84cc');
defMat('lilac', '2e1c46 4f3472 7755a0 a180c6 c8abe2 ecd6f8');
defMat('navy', '0a0e1c 141b34 222c4e 34416a 4d5d88 7285a8');
defMat('teal', '071818 0f2f2f 1a4a48 2a6964 468a80 79b4a2');
defMat('cream', '5c4a3e 8c7660 b8a284 dcc9a4 f4e6c6 fffaea');
defMat('linen', '463a36 6e5e54 988676 bfae98 dfd2ba f6eedc');
defMat('rag', '14120f 26221b 3c362a 57503c 746b50 94896a');
defMat('ragBlue', '10131a 1e2430 303a48 475463 63717d 8a9698');
defMat('ragPlum', '1a1016 301c28 4c2d3c 6b4453 8c616c b08a8c');
defMat('straw', '2c1d0c 543a16 806024 ac8838 d2b258 eed88c');
defMat('brown', '170d0c 2e1b17 4b2e25 6b4636 8c624a ad8465');
defMat('trouser', '0c0b10 18161d 27242c 3a363e 524d52');
defMat('white', '6a6e80 9a9eac c4c8d0 e4e6e6 ffffff');
defMat('ink', '06060a 0c0b14 15131f 211d2e 302a40');
defMat('vellum', '4a3426 7a5c40 a8875e d0b283 ecd8ac fff4d6');

// creatures and hazards
defMat('bone', '3a2c28 685448 98826c c4b092 e6d8ba fff8e4');
defMat('mask', '6a5c54 a09184 cabdac e8dfcf fffaf0', { lo: 0.2 });
defMat('root', '0c0809 1b1212 2e1f1b 453027 604537 7e604a');
defMat('rootDark', '050304 0e090a 1a1112 2a1c1a 3f2d27 5e4a3d');
defMat('antler', '2c201e 5a463a 8a7058 b89d7c dcc6a0 f8ecd0');
defMat('blossom', 'a8788a d8aab0 f2d4d0 fff2ea ffffff', { lo: 0.15 });
defMat('blossomPink', '6e2348 a83a68 dc6490 f698b4 ffcfd8 fff0f0', { lo: 0.1 });
defMat('leaf', '0c1a10 17301a 274b22 3f6c2c 62903a 93b856 c8dc80');
defMat('moss', '10180c 1f2c12 33451a 4d6424 6d8432 94a548');
defMat('apple', '40080c 74121a ae1f22 dc4030 f87850 ffc090');
defMat('flower', '7a3a8a a85cb0 d48cd0 f0c0e4 fff0fa');
defMat('stone', '15161c 262931 3b4048 565b61 787c7c 9d9e96 c4c1b0');
defMat('stoneWarm', '1b1718 312a2a 4b4240 6b5f58 8d8072 b0a38c d4c8aa');
defMat('stonePale', '2a2c38 474a58 6b6e78 93959a b8b8b2 dad8c8 f6f2e0');
defMat('brick', '1c0c0b 3a1812 5e281a 854026 aa5f38 c98652');
defMat('roof', '0c0f1a 171d2e 252e45 384460 505f7c 71829a');
defMat('water', '06262c 0b3c42 13575a 23787a 47a09a 8ad2c2');

// light sources
defMat('glow', 'b85414 e8862a ffb850 ffdf8c fff8d8', { emis: true });
defMat('glowViolet', '4a1fa8 7a3fe0 ab6cff d8a8ff fbeaff', { emis: true });
defMat('glowTeal', '107a80 2cb8b0 7af0dc d8fff4', { emis: true });
defMat('ember', '7a1c0a c83a10 ff7a24 ffc65a fff0b0', { emis: true });
defMat('molten', 'a83208 e8620e ff9c28 ffd668 fffbd8', { emis: true });
defMat('redEye', 'b01010 ff3a20 ff9a60', { emis: true });
defMat('glass', '1e4a5a 3a7c8c 78b8bc c8ece4 ffffff', { metal: 0.4 });
defMat('ghost', '1c4c54 2f7c7e 5ab4a8 9fe0cc e0fff0', { lo: 0.1 });
defMat('heart', '8a1010 e03018 ff7a30 ffd070 fffbe0', { emis: true });
