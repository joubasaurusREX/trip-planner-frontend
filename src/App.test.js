import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

// Custom render function that provides router context
const renderWithRouter = (ui, { route = '/' } = {}) => {
  window.history.pushState({}, 'Test page', route);
  return render(ui, { wrapper: MemoryRouter });
};

test('renders the application', () => {
  renderWithRouter(<App />);
  
  // Test for elements that actually exist in your App
  // Example: if you have a navigation element
  const navElement = screen.getByRole('navigation');
  expect(navElement).toBeInTheDocument();
  
  // Or if you have a heading
  const heading = screen.getByRole('heading');
  expect(heading).toBeInTheDocument();
});
