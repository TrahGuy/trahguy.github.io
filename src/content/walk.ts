// The path from Mercy's steps to the chart: the middle of the mud in /dawn/ground.webp and /dawn/ground-phone.webp, which
// were painted along these points. 100 units are the page's width, and y = 0 is the foot of her steps.
import type { Point } from '../lib/steps';

export interface Walk {
  line: readonly Point[];
  height: number;   // of the whole ground, down to Tito Baloy's street
  apart: number;    // from the middle of the path to each foot
}

export const laptop: Walk = {
  line: [[76, 1.5], [69.5, 11], [58, 22], [47.5, 34], [41, 46], [41, 56], [47, 66], [53, 76], [55, 87], [53, 99], [51, 116]],
  height: 172,
  apart: 1.9,
};

export const phone: Walk = {
  line: [[66, 3], [60, 14], [48, 28], [34, 44], [20, 60], [14, 78], [17, 96], [34, 112], [60, 124], [82, 138], [86, 156], [78, 174], [54, 188],
    [28, 202], [14, 220], [14, 244], [24, 264], [50, 278], [76, 292], [87, 312], [84, 336], [64, 354], [36, 370], [22, 390], [30, 412], [48, 432]],
  height: 590,
  apart: 5,
};
