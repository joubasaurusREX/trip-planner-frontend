import React, { useState } from 'react';
// Import Droppable from react-beautiful-dnd is no longer needed directly here
import { DragDropContext, Draggable } from 'react-beautiful-dnd';
// Import the wrapper
import { StrictModeDroppable } from '../StrictModeDroppable/StrictModeDroppable';
import AddLocationModal from '../AddLocationModal/AddLocationModal';
import './LocationsList.css';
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
    <div className="locations-list-container">
      <div className="locations-header">
        <h3>Destinations</h3>
        <button
          className="add-location-button"
          onClick={() => setIsModalOpen(true)}
        >
          Add Location
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        {/* Use the StrictModeDroppable wrapper */}
        <StrictModeDroppable droppableId="locationsDroppable">
          {(provided, snapshot) => (
            <ul
              {...provided.droppableProps}
              ref={provided.innerRef}
              className={`locations-list ${snapshot.isDraggingOver ? 'dragging-over' : ''}`}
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
                        {...provided.dragHandleProps}
                        className={`location-item ${snapshot.isDragging ? 'dragging' : ''}`}
                        style={{
                          ...provided.draggableProps.style,
                        }}
                      >
                        <div className="location-info">
                          <span className="location-number">{index + 1}</span>
                          <div className="location-details">
                            <h4>{location.address || location.place_name || 'Unnamed Location'}</h4>
                          </div>
                        </div>
                        <button
                          className="delete-button"
                          onClick={() => handleDelete(location, index)}
                          title="Remove location"
                        >
                          ✕
                        </button>
                      </li>
                    )}
                  </Draggable>
                ))
              ) : (
                 !snapshot.isDraggingOver && (
                    <div className="no-locations">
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