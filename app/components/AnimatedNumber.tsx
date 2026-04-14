"use client";

import { useEffect, useState } from "react";
import { animate } from "framer-motion";

interface Props {
  value: number;
}

export function AnimatedNumber({ value }: Props) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate(cur) {
        setDisplayValue(Math.round(cur));
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{displayValue}</span>;
}
