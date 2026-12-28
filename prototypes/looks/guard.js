// One original drawing of the Guard, as named shapes. Each look renders the same shapes in its own material.
// Space: 1000 x 1000, the figure cut off at the waist by the bottom edge.
const mirror = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${1000 - x} ${y}`);
const PAULDRON = 'M408 556 C330 528 250 580 232 690 C282 712 345 700 384 662 Z', PAULDRON2 = 'M240 682 C285 706 340 698 376 668 L370 716 C330 748 280 752 236 732 Z', UPPER = 'M240 728 C285 752 330 746 364 722 L338 880 L226 880 Z';
export const S = {
  moon: 'M500 90 C652 90 775 213 775 365 C775 517 652 640 500 640 C348 640 225 517 225 365 C225 213 348 90 500 90 Z',
  towerL: 'M-20 1000 L-20 420 L20 420 L20 385 L55 385 L55 420 L90 420 L90 385 L125 385 L125 420 L160 420 L160 470 L142 490 L142 1000 Z',
  towerR: 'M1020 1000 L1020 330 L985 330 L985 295 L950 295 L950 330 L915 330 L915 295 L880 295 L880 330 L845 330 L845 380 L863 400 L863 1000 Z',
  windowL: 'M62 640 L62 580 C62 556 98 556 98 580 L98 640 Z', windowR: 'M925 540 L925 480 C925 456 961 456 961 480 L961 540 Z', windowR2: 'M925 740 L925 680 C925 656 961 656 961 680 L961 740 Z',
  shaft: 'M181 200 L197 200 L197 1000 L181 1000 Z', spike: 'M189 -20 C198 40 208 80 210 128 L168 128 C170 80 180 40 189 -20 Z',
  blade: 'M181 140 C150 120 120 122 84 96 C52 160 52 250 84 316 C120 288 150 282 181 262 Z', hook: 'M197 160 C230 166 262 184 290 216 C256 214 226 222 197 240 Z',
  plume: 'M492 176 C478 96 540 22 640 28 C720 32 790 84 806 170 C818 232 800 296 764 336 C770 286 756 250 728 226 C734 262 724 288 704 306 C700 246 668 206 616 196 C574 188 534 192 508 206 Z',
  plume2: 'M508 172 C540 110 610 84 672 106 C726 126 756 170 762 222 C728 172 676 150 622 156 C578 160 540 172 508 172 Z',
  upperL: UPPER, upperR: mirror(UPPER), body: 'M392 552 C440 588 560 588 608 552 L652 650 C664 770 640 880 622 1000 L378 1000 C360 880 336 770 348 650 Z',
  gorget: 'M432 478 L568 478 L606 556 C560 596 440 596 394 556 Z',
  helm: 'M404 330 C400 226 444 164 500 158 C556 164 600 226 596 330 L586 436 C572 484 536 510 500 524 C464 510 428 484 414 436 Z',
  brow: 'M402 300 C440 282 480 276 500 252 C520 276 560 282 598 300 L597 334 C560 324 524 328 500 344 C476 328 440 324 403 334 Z',
  slit: 'M412 348 C440 340 474 346 500 362 C526 346 560 340 588 348 L585 368 C558 362 526 368 500 384 C474 368 442 362 415 368 Z',
  crest: 'M492 160 L508 160 L508 254 L500 268 L492 254 Z', nose: 'M500 384 L508 420 L508 506 L500 514 L492 506 L492 420 Z',
  pauldronL: PAULDRON, pauldronR: mirror(PAULDRON), lameL: PAULDRON2, lameR: mirror(PAULDRON2),
  foreL: 'M222 884 L340 884 C338 940 300 968 262 960 L146 806 L216 764 Z', copL: 'M206 866 C240 838 320 838 350 872 C352 920 316 946 276 944 C236 940 206 910 206 866 Z', fistL: 'M150 744 C166 722 214 720 232 742 C244 772 242 804 226 826 C206 842 168 840 152 820 C142 796 140 768 150 744 Z',
  foreR: 'M660 884 L778 884 C782 934 744 968 700 962 L536 866 L566 792 Z', copR: 'M650 872 C680 838 760 838 794 866 C794 910 764 940 724 944 C684 946 648 920 650 872 Z',
  letter: 'M412 662 L604 626 L632 772 L440 808 Z', flap: 'M412 662 L604 626 L530 734 Z', seal: 'M530 704 C520 690 498 698 502 718 C506 736 528 744 538 754 C544 742 562 726 558 708 C554 690 534 690 530 704 Z',
  fistR: 'M544 782 C564 764 606 772 616 794 C622 824 612 860 592 874 C566 878 542 866 532 846 C526 822 530 798 544 782 Z',
  holes: [[452, 424], [466, 408], [482, 424], [467, 442], [518, 424], [534, 408], [548, 424], [533, 442]],
};
// Back to front, by material
export const ORDER = [['towerL', 'stone'], ['towerR', 'stone'], ['windowL', 'gold'], ['windowR', 'gold'], ['windowR2', 'gold'], ['shaft', 'wood'], ['spike', 'steel'], ['blade', 'steel'], ['hook', 'steel'], ['upperL', 'cloth'], ['upperR', 'cloth'], ['body', 'steel'], ['gorget', 'steel2'], ['plume', 'plume'], ['plume2', 'plume2'],
  ['helm', 'steel'], ['crest', 'gold'], ['brow', 'steel2'], ['slit', 'dark'], ['nose', 'steel2'], ['lameL', 'steel'], ['lameR', 'steel'], ['pauldronL', 'steel2'], ['pauldronR', 'steel2'], ['foreL', 'steel'], ['copL', 'gold'], ['fistL', 'steel2'], ['letter', 'paper'], ['flap', 'paper2'], ['seal', 'wax'], ['foreR', 'steel'], ['copR', 'gold'], ['fistR', 'steel2']];
// The halberd hangs a little lower, clear of the number in the corner
for (const k of ['spike', 'blade', 'hook']) S[k] = S[k].replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${x} ${+y + 95}`);
export const RULE = ['Name any card but a Guard.', 'If the player you choose holds it,', 'they are out of the round.'];
