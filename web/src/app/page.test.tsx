import { render, screen } from '@testing-library/react';
import Page from './page';

describe('Page', () => {
  it('renders the heading', () => {
    render(<Page />);

    const heading = screen.getByText('Home Page');

    expect(heading).toBeInTheDocument();
  });
});
