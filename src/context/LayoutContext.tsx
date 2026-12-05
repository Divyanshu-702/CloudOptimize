import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type LayoutMode = 'auto' | 'compact' | 'expanded' | 'master-detail';
export type Density = 'compact' | 'comfortable' | 'spacious';
export type SidebarBehavior = 'expanded' | 'collapsed' | 'auto';

interface ScreenMetrics {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isUltraWide: boolean;
  aspectRatio: string;
}

interface LayoutContextType {
  metrics: ScreenMetrics;
  mode: LayoutMode;
  density: Density;
  sidebarBehavior: SidebarBehavior;
  isSidebarCollapsed: boolean;
  gridCols: number; // computed optimal columns (1 to 4)
  setLayoutMode: (mode: LayoutMode) => void;
  setDensity: (density: Density) => void;
  setSidebarBehavior: (behavior: SidebarBehavior) => void;
  toggleSidebarCollapse: () => void;
  resetLayoutDefaults: () => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

const getBreakpoint = (width: number): Breakpoint => {
  if (width >= 1536) return '2xl';
  if (width >= 1280) return 'xl';
  if (width >= 1024) return 'lg';
  if (width >= 768) return 'md';
  return 'sm';
};

export const LayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const [mode, setModeState] = useState<LayoutMode>(() => {
    const saved = localStorage.getItem('cloud_optimize_layout_mode');
    if (saved === 'auto' || saved === 'compact' || saved === 'expanded' || saved === 'master-detail') {
      return saved;
    }
    return 'auto';
  });

  const [density, setDensityState] = useState<Density>(() => {
    const saved = localStorage.getItem('cloud_optimize_layout_density');
    if (saved === 'compact' || saved === 'comfortable' || saved === 'spacious') {
      return saved;
    }
    return 'comfortable';
  });

  const [sidebarBehavior, setSidebarBehaviorState] = useState<SidebarBehavior>(() => {
    const saved = localStorage.getItem('cloud_optimize_sidebar_behavior');
    if (saved === 'expanded' || saved === 'collapsed' || saved === 'auto') {
      return saved;
    }
    return 'auto';
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Resize Listener
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const bp = getBreakpoint(windowSize.width);

  const metrics: ScreenMetrics = {
    width: windowSize.width,
    height: windowSize.height,
    breakpoint: bp,
    isMobile: bp === 'sm',
    isTablet: bp === 'md',
    isDesktop: bp === 'lg' || bp === 'xl' || bp === '2xl',
    isUltraWide: bp === '2xl',
    aspectRatio: `${(windowSize.width / (windowSize.height || 1)).toFixed(2)}:1`,
  };

  // Automatically update sidebar collapse status based on sidebarBehavior & width
  useEffect(() => {
    if (sidebarBehavior === 'collapsed') {
      setIsSidebarCollapsed(true);
    } else if (sidebarBehavior === 'expanded') {
      setIsSidebarCollapsed(false);
    } else {
      // 'auto' mode
      if (windowSize.width < 1280 && windowSize.width >= 768) {
        setIsSidebarCollapsed(true); // Collapsed icon rail on laptop/tablet
      } else {
        setIsSidebarCollapsed(false);
      }
    }
  }, [sidebarBehavior, windowSize.width]);

  // Compute recommended grid columns
  const computeGridCols = useCallback(() => {
    if (mode === 'compact') {
      if (metrics.width >= 1536) return 5;
      if (metrics.width >= 1280) return 4;
      if (metrics.width >= 768) return 3;
      return 1;
    }
    if (mode === 'expanded') {
      if (metrics.width >= 1280) return 3;
      if (metrics.width >= 768) return 2;
      return 1;
    }
    // 'auto' mode
    if (metrics.width >= 1536) return 4;
    if (metrics.width >= 1280) return 4;
    if (metrics.width >= 1024) return 3;
    if (metrics.width >= 768) return 2;
    return 1;
  }, [metrics.width, mode]);

  const gridCols = computeGridCols();

  const setLayoutMode = (newMode: LayoutMode) => {
    setModeState(newMode);
    localStorage.setItem('cloud_optimize_layout_mode', newMode);
  };

  const setDensity = (newDensity: Density) => {
    setDensityState(newDensity);
    localStorage.setItem('cloud_optimize_layout_density', newDensity);
  };

  const setSidebarBehavior = (behavior: SidebarBehavior) => {
    setSidebarBehaviorState(behavior);
    localStorage.setItem('cloud_optimize_sidebar_behavior', behavior);
  };

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  const resetLayoutDefaults = () => {
    setModeState('auto');
    setDensityState('comfortable');
    setSidebarBehaviorState('auto');
    localStorage.removeItem('cloud_optimize_layout_mode');
    localStorage.removeItem('cloud_optimize_layout_density');
    localStorage.removeItem('cloud_optimize_sidebar_behavior');
  };

  return (
    <LayoutContext.Provider
      value={{
        metrics,
        mode,
        density,
        sidebarBehavior,
        isSidebarCollapsed,
        gridCols,
        setLayoutMode,
        setDensity,
        setSidebarBehavior,
        toggleSidebarCollapse,
        resetLayoutDefaults,
      }}
    >
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayout = (): LayoutContextType => {
  const context = useContext(LayoutContext);
  if (!context) {
    throw new Error('useLayout must be used within a LayoutProvider');
  }
  return context;
};
