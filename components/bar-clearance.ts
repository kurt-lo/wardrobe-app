import { createContext, useContext } from 'react';

/** The space the floating bar covers at the bottom of a tab screen. 0 where there is no bar. */
export const BarClearanceContext = createContext(0);

/** Use as the bottom padding of scrolling content, so its end can scroll clear of the bar. */
export const useBarClearance = (): number => useContext(BarClearanceContext);
