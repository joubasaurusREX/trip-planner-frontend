import React, { useEffect, useState } from 'react';
import { Droppable } from 'react-beautiful-dnd';

/**
 * Wrapper around react-beautiful-dnd's Droppable component
 * to prevent errors when used with React.StrictMode in development.
 * See: https://github.com/atlassian/react-beautiful-dnd/issues/2399#issuecomment-1175638194
 */
export const StrictModeDroppable = ({ children, ...props }) => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    // Debounce the enabling using requestAnimationFrame to ensure
    // React has finished its initial render pass.
    const animation = requestAnimationFrame(() => setEnabled(true));

    // Cleanup function to cancel the frame if the component unmounts
    return () => {
      cancelAnimationFrame(animation);
      setEnabled(false); // Reset on unmount
    };
  }, []); // Empty dependency array ensures this runs only once on mount

  if (!enabled) {
    return null; // Render nothing until enabled
  }

  // Render the actual Droppable component once enabled
  return <Droppable {...props}>{children}</Droppable>;
};