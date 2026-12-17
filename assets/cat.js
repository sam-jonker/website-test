// Two overlapping cuts in receipt 27. The chin turns around the collar
// while the paws and the tail stay in contact with the ledge.
(() => {
  const body = new Path2D(`M669 388 Q714 380 773 361
    L797 359 Q805 370 827 378 L837 387 862 393 871 399
    Q915 412 949 457 L962 476 967 492 979 510 981 522 988 533
    L992 553 997 560 1002 580 1006 605 1008 628
    Q1011 649 1000 676 L997 705 Q998 731 966 742
    Q929 755 874 743 L855 742 Q838 748 806 748
    L790 746 783 742 772 748 Q757 759 725 756
    L720 752 Q721 733 736 713 L741 697 747 684
    L734 686 714 679 Q683 671 695 650 Q706 640 724 645
    L721 612 723 590 714 576 702 553 689 531 678 517
    L674 505 669 497 666 485 661 469 662 460 658 443 660 433
    L657 426 659 416 661 404 665 391 Z`);
  const head = new Path2D(`M668 391 L672 359 677 337 682 319
    L682 298 684 286 Q680 263 684 246 Q689 230 698 228
    Q704 227 712 238 L722 251 741 250 754 252 768 249
    L781 252 Q803 231 815 230 Q823 235 821 258
    L818 275 822 292 821 322 817 338 818 354
    Q811 375 794 381 L787 385 Q755 409 715 421
    Q675 421 668 391 Z`);

  function create(image) {
    const ctx = window.prints.surface(388,568);
    ctx.translate(-636,-195);
    function cut(path) {
      ctx.save();
      ctx.clip(path);
      ctx.drawImage(image,0,0,1720,948);
      ctx.restore();
    }
    let attention = 0;
    function paint() {
      ctx.clearRect(636,195,388,568);
      cut(body);
      ctx.save();
      ctx.translate(739,392 - attention*5);
      ctx.rotate(-.218*attention);
      ctx.translate(-739,-392);
      cut(head);
      ctx.restore();
    }
    function update(dt, alert) {
      const target = alert ? 1 : 0;
      if (attention === target) return;
      attention += (target-attention)*(1-Math.exp(-dt*(alert ? 7 : 3.7)));
      if (Math.abs(target-attention) < .003) attention = target;
      paint();
    }
    paint();
    return {canvas:ctx.canvas, update};
  }
  window.cat = {create};
})();
