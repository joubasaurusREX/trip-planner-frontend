import React, { useState } from 'react';
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
import { StrictModeDroppable } from '../StrictModeDroppable/StrictModeDroppable';
import AddLocationModal from '../AddLocationModal/AddLocationModal';
import { Button } from '@/components/ui/button';
import { Trash2, Plus, GripVertical } from 'lucide-react';
import logger from '../../utils/logger';

const COMPONENT_NAME = 'LocationsList';

// Helper function to reorder the list
const reorder = (list, startIndex, endIndex) => {
  const result = Array.from(list);
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);
  return result;
};

function LocationsList({ locations = [], onLocationDelete, onAddLocation, onLocationsReorder }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  logger.info(COMPONENT_NAME, "Received locations:", locations);

  const handleAddLocation = (locationData) => {
    onAddLocation(locationData); // Call parent's add function
    setIsModalOpen(false);
  };

  const handleDelete = (location, index) => { // Pass index for potential use
    const confirm = window.confirm(`Are you sure you want to remove ${location.address || location.place_name || 'this location'}?`);
    if (confirm) {
      onLocationDelete(location); // Call parent's delete function
    }
  };

  // Drag end handler
  const onDragEnd = (result) => {
    // Dropped outside the list
    if (!result.destination) {
      logger.info(COMPONENT_NAME, 'Drag ended outside droppable area');
      return;
    }

    // Dropped in the same place
    if (result.destination.index === result.source.index) {
      logger.info(COMPONENT_NAME, 'Drag ended in the same position');
      return;
    }

    logger.info(COMPONENT_NAME, 'Reordering locations', { from: result.source.index, to: result.destination.index });

    const reorderedLocations = reorder(
      locations,
      result.source.index,
      result.destination.index
    );

    // Call the parent handler to update the state
    if (onLocationsReorder) {
      onLocationsReorder(reorderedLocations);
    } else {
      logger.warn(COMPONENT_NAME, 'onLocationsReorder prop is missing');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Destinations</h3>
        <Button size="sm" onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Location
        </Button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        {/* Use the StrictModeDroppable wrapper */}
        <StrictModeDroppable droppableId="locationsDroppable">
          {(provided, snapshot) => (
            <ul
              {...provided.droppableProps}
              ref={provided.innerRef}
              className={`rounded-lg border bg-card transition-colors ${snapshot.isDraggingOver ? 'border-primary/50' : ''}`}
            >
              {locations && locations.length > 0 ? (
                locations.map((location, index) => (
                  <Draggable
                    // Ensure location_id is stable and unique. If adding client-side, generate a temp UUID.
                    key={location.location_id || `temp-key-${index}`}
                    // draggableId MUST be stable based on item identity, not index.
                    draggableId={String(location.location_id || `temp-id-${index}`)} // Use String() for safety
                    index={index}
                  >
                    {(provided, snapshot) => (
                      <li
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`flex items-center gap-3 p-3 border-b last:border-0 ${snapshot.isDragging ? 'shadow-md bg-background rounded-lg' : ''}`}
                        style={{ ...provided.draggableProps.style }}
                      >
                        <span {...provided.dragHandleProps} className="text-muted-foreground cursor-grab">
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-medium text-muted-foreground w-5 text-center">{index + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {location.address || location.place_name || 'Unnamed Location'}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleDelete(location, index)}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    )}
                  </Draggable>
                ))
              ) : (
                 !snapshot.isDraggingOver && (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      <p>No destinations added yet.</p>
                      <p>Click "Add Location" to start building your trip.</p>
                    </div>
                 )
              )}
              {provided.placeholder}
            </ul>
          )}
        </StrictModeDroppable>
      </DragDropContext>

      <AddLocationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddLocation={handleAddLocation} // Pass the internal handler
      />
    </div>
  );
}

export default LocationsList;