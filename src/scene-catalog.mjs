// Appearance-complete component scenes, separate from the legacy hull-only CATALOG.
// Each factory yields the same source-space scene contract for toThreeWatercraft().
import {createMotorboat} from './motorboat.mjs';
import {createSpeedboat} from './speedboat.mjs';
import {createPontoon} from './pontoon.mjs';
import {createJetSki} from './jetski.mjs';
import {createSailboat} from './sailboat.mjs';
import {createTourBoat} from './tourboat.mjs';
import {createTugboat} from './tugboat.mjs';
import {createYacht} from './yacht.mjs';
import {createTrawler} from './trawler.mjs';
import {createHouseboat} from './houseboat.mjs';
export const SCENE_CATALOG=Object.freeze({
  motorboat:Object.freeze({factory:createMotorboat,length:6,beam:2.2,draft:.35,stations:16}),
  speedboat:Object.freeze({factory:createSpeedboat,length:6.2,beam:2.1,draft:.28,stations:20}),
  pontoon:Object.freeze({factory:createPontoon,length:5.5,beam:2.4,draft:.33,stations:16}),
  jetski:Object.freeze({factory:createJetSki,length:3.2,beam:1.15,draft:.2,stations:16}),
  sailboat:Object.freeze({factory:createSailboat,length:5.2,beam:1.7,draft:.3,stations:16}),
  tourboat:Object.freeze({factory:createTourBoat,length:11.4,beam:3.2,draft:.55,stations:24}),
  tugboat:Object.freeze({factory:createTugboat,length:8.8,beam:3.5,draft:.75,stations:20}),
  yacht:Object.freeze({factory:createYacht,length:14.4,beam:4.2,draft:1.2,stations:28}),
  trawler:Object.freeze({factory:createTrawler,length:19,beam:5.4,draft:1.25,stations:28}),
  houseboat:Object.freeze({factory:createHouseboat,length:10,beam:3.6,draft:.48,stations:24}),
});
