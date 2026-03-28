import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { InteractionLogsViewer } from './InteractionLogsViewer';

// Mock the moderator service
const mockModeratorService = {
  getModeratorLogs: jest.fn(),
  formatLogsForModeratorView: jest.fn(),
  formatLogsForProjectLeadView: jest.fn()
};

jest.mock('../../services/moderatorService', () => ({
  ModeratorService: jest.fn().mockImplementation(() => mockModeratorService)
}));

// Mock the auth hook
const mockUseAuth = jest.fn();
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => mockUseAuth()
}));

describe('InteractionLogsViewer', () => {
  const mockLogs = [
    {
      id: 'log-1',
      moderatorId: 'mod-123',
      moderatorEmail: 'mod1@test.com',
      action: 'post_created',
      actionType: 'post_created',
      timestamp: new Date('2025-01-10T12:00:00Z'),
      details: { postId: 'post-123', title: 'Test Post' },
      projectId: 'project-123'
    },
    {
      id: 'log-2',
      moderatorId: 'mod-456',
      moderatorEmail: 'mod2@test.com',
      action: 'settings_updated',
      actionType: 'settings_updated',
      timestamp: new Date('2025-01-10T11:30:00Z'),
      details: { section: 'account', field: 'email' },
      projectId: 'project-123'
    },
    {
      id: 'log-3',
      moderatorId: 'mod-123',
      moderatorEmail: 'mod1@test.com',
      action: 'message_sent',
      actionType: 'message_sent',
      timestamp: new Date('2025-01-10T11:00:00Z'),
      details: { messageId: 'msg-789', recipient: 'user-456' },
      projectId: 'project-123'
    }
  ];

  const mockProps = {
    projectId: 'project-123'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockModeratorService.getModeratorLogs.mockResolvedValue(mockLogs);
    mockModeratorService.formatLogsForModeratorView.mockImplementation(logs => 
      logs.map(log => ({ ...log, moderatorId: undefined }))
    );
    mockModeratorService.formatLogsForProjectLeadView.mockImplementation(logs => logs);
  });

  describe('1.8-UNIT-015: Log Filtering and Display Logic', () => {
    it('should format logs correctly for moderator view', async () => {
      mockUseAuth.mockReturnValue({
        user: {
          userType: 'moderator',
          userId: 'mod-123',
          projectId: 'project-123'
        }
      });

      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(mockModeratorService.formatLogsForModeratorView).toHaveBeenCalledWith(mockLogs);
      });

      // Should show logs without moderator IDs
      expect(screen.getByText('Test Post')).toBeInTheDocument();
      expect(screen.getByText('mod1@test.com')).toBeInTheDocument();
      expect(screen.queryByText('mod-123')).not.toBeInTheDocument(); // ID should be hidden
    });

    it('should format logs correctly for project lead view', async () => {
      mockUseAuth.mockReturnValue({
        user: {
          userType: 'project_lead',
          userId: 'lead-123',
          projectId: 'project-123'
        }
      });

      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(mockModeratorService.formatLogsForProjectLeadView).toHaveBeenCalledWith(mockLogs);
      });

      // Should show logs with moderator identification
      expect(screen.getByText('mod-123')).toBeInTheDocument();
      expect(screen.getByText('mod1@test.com')).toBeInTheDocument();
    });
  });

  describe('1.8-INT-017: Log Retrieval from Database', () => {
    it('should fetch logs on component mount', async () => {
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      render(<InteractionLogsViewer {...mockProps} />);

      expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledWith('project-123');
      
      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });
    });

    it('should handle empty logs gracefully', async () => {
      mockModeratorService.getModeratorLogs.mockResolvedValue([]);
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/no moderator activity found/i)).toBeInTheDocument();
      });
    });

    it('should refresh logs when refresh button is clicked', async () => {
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(1);
      });

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(2);
    });
  });

  describe('Log Filtering and Search', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { userType: 'project_lead', projectId: 'project-123' }
      });
    });

    it('should filter logs by action type', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });

      // Open filter dropdown
      const filterButton = screen.getByRole('button', { name: /filter by action/i });
      await user.click(filterButton);

      // Select 'post_created' filter
      const postCreatedOption = screen.getByRole('option', { name: /post created/i });
      await user.click(postCreatedOption);

      // Should only show post creation logs
      expect(screen.getByText('Test Post')).toBeInTheDocument();
      expect(screen.queryByText(/settings_updated/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/message_sent/i)).not.toBeInTheDocument();
    });

    it('should filter logs by moderator', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getAllByText(/mod1@test.com|mod2@test.com/).length).toBeGreaterThan(0);
      });

      // Open moderator filter dropdown
      const moderatorFilterButton = screen.getByRole('button', { name: /filter by moderator/i });
      await user.click(moderatorFilterButton);

      // Select specific moderator
      const mod1Option = screen.getByRole('option', { name: /mod1@test.com/i });
      await user.click(mod1Option);

      // Should only show logs from mod1
      expect(screen.getAllByText('mod1@test.com')).toHaveLength(2); // post and message
      expect(screen.queryByText('mod2@test.com')).not.toBeInTheDocument();
    });

    it('should search logs by content', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/search logs/i);
      await user.type(searchInput, 'Test Post');

      // Should filter to show only logs containing "Test Post"
      expect(screen.getByText('Test Post')).toBeInTheDocument();
      expect(screen.queryByText(/settings_updated/i)).not.toBeInTheDocument();
    });

    it('should filter logs by date range', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getAllByRole('row')).toHaveLength(4); // 3 logs + header
      });

      // Set date range to only include logs from today
      const startDateInput = screen.getByLabelText(/start date/i);
      const endDateInput = screen.getByLabelText(/end date/i);

      await user.type(startDateInput, '2025-01-10');
      await user.type(endDateInput, '2025-01-10');

      // All logs should still be visible as they're all from 2025-01-10
      expect(screen.getAllByRole('row')).toHaveLength(4);

      // Change to exclude all logs
      await user.clear(startDateInput);
      await user.type(startDateInput, '2025-01-11');

      // Should show no logs
      expect(screen.getByText(/no logs found/i)).toBeInTheDocument();
    });

    it('should clear all filters', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      // Apply some filters
      const searchInput = screen.getByPlaceholderText(/search logs/i);
      await user.type(searchInput, 'Test Post');

      const filterButton = screen.getByRole('button', { name: /filter by action/i });
      await user.click(filterButton);
      const postCreatedOption = screen.getByRole('option', { name: /post created/i });
      await user.click(postCreatedOption);

      // Clear all filters
      const clearFiltersButton = screen.getByRole('button', { name: /clear filters/i });
      await user.click(clearFiltersButton);

      // Should show all logs again
      await waitFor(() => {
        expect(screen.getAllByRole('row')).toHaveLength(4); // All 3 logs + header
      });
      expect(searchInput).toHaveValue('');
    });
  });

  describe('Log Display and Formatting', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { userType: 'project_lead', projectId: 'project-123' }
      });
    });

    it('should display logs in chronological order (newest first)', async () => {
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        const timestamps = screen.getAllByText(/\d{1,2}:\d{2} [AP]M/);
        expect(timestamps[0]).toHaveTextContent('12:00 PM'); // Most recent
        expect(timestamps[1]).toHaveTextContent('11:30 AM');
        expect(timestamps[2]).toHaveTextContent('11:00 AM'); // Oldest
      });
    });

    it('should format different action types appropriately', async () => {
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        // Post creation
        expect(screen.getByText(/created post/i)).toBeInTheDocument();
        expect(screen.getByText('Test Post')).toBeInTheDocument();

        // Settings update
        expect(screen.getByText(/updated settings/i)).toBeInTheDocument();
        expect(screen.getByText(/account section/i)).toBeInTheDocument();

        // Message sent
        expect(screen.getByText(/sent message/i)).toBeInTheDocument();
      });
    });

    it('should show expandable details for complex actions', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });

      // Click to expand details
      const expandButton = screen.getAllByRole('button', { name: /show details/i })[0];
      await user.click(expandButton);

      // Should show detailed information
      expect(screen.getByText('post-123')).toBeInTheDocument();
      expect(screen.getByText(/full details/i)).toBeInTheDocument();
    });
  });

  describe('Pagination', () => {
    beforeEach(() => {
      // Mock a large number of logs
      const manyLogs = Array.from({ length: 50 }, (_, i) => ({
        id: `log-${i}`,
        moderatorId: 'mod-123',
        moderatorEmail: 'mod@test.com',
        action: `action_${i}`,
        actionType: 'test_action',
        timestamp: new Date(Date.now() - i * 60000), // 1 minute apart
        details: { content: `Log entry ${i}` },
        projectId: 'project-123'
      }));

      mockModeratorService.getModeratorLogs.mockResolvedValue(manyLogs);
      mockUseAuth.mockReturnValue({
        user: { userType: 'project_lead', projectId: 'project-123' }
      });
    });

    it('should paginate logs with default page size', async () => {
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        // Should show first 20 logs by default
        expect(screen.getAllByRole('row')).toHaveLength(21); // 20 logs + header
      });

      expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /next page/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled();
    });

    it('should navigate between pages', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
      });

      // Go to next page
      const nextButton = screen.getByRole('button', { name: /next page/i });
      await user.click(nextButton);

      expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /previous page/i })).toBeEnabled();

      // Go to previous page
      const prevButton = screen.getByRole('button', { name: /previous page/i });
      await user.click(prevButton);

      expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
    });

    it('should allow changing page size', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getAllByRole('row')).toHaveLength(21); // 20 + header
      });

      // Change page size to 50
      const pageSizeSelect = screen.getByLabelText(/logs per page/i);
      await user.selectOptions(pageSizeSelect, '50');

      // Should show all 50 logs on one page
      await waitFor(() => {
        expect(screen.getAllByRole('row')).toHaveLength(51); // 50 logs + header
      });
      expect(screen.getByText(/page 1 of 1/i)).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle log fetching errors', async () => {
      mockModeratorService.getModeratorLogs.mockRejectedValue(new Error('Failed to fetch logs'));
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/failed to load logs/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      });
    });

    it('should retry fetching logs on error', async () => {
      mockModeratorService.getModeratorLogs
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockLogs);

      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/failed to load logs/i)).toBeInTheDocument();
      });

      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      await waitFor(() => {
        expect(screen.getByText('Test Post')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { userType: 'project_lead', projectId: 'project-123' }
      });
    });

    it('should have proper ARIA labels and roles', async () => {
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        const table = screen.getByRole('table');
        expect(table).toHaveAttribute('aria-label', 'Moderator activity logs');

        const searchInput = screen.getByRole('searchbox');
        expect(searchInput).toHaveAttribute('aria-label', 'Search logs');
      });
    });

    it('should support keyboard navigation for filters', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /filter by action/i })).toBeInTheDocument();
      });

      // Tab to filter button and activate with Enter
      await user.tab();
      const filterButton = screen.getByRole('button', { name: /filter by action/i });
      expect(filterButton).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Use arrow keys to navigate options
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      // Filter should be applied
      expect(screen.getByDisplayValue(/post created/i)).toBeInTheDocument();
    });

    it('should announce filter changes to screen readers', async () => {
      const user = userEvent.setup();
      render(<InteractionLogsViewer {...mockProps} />);

      await waitFor(() => {
        expect(screen.getAllByRole('row')).toHaveLength(4);
      });

      const searchInput = screen.getByRole('searchbox');
      await user.type(searchInput, 'Test Post');

      // Should announce the filter result
      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(/filtered to 1 result/i);
      });
    });
  });

  describe('Real-time Updates', () => {
    it('should auto-refresh logs periodically', async () => {
      jest.useFakeTimers();
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      render(<InteractionLogsViewer {...mockProps} autoRefresh={true} refreshInterval={30000} />);

      expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(1);

      // Fast-forward 30 seconds
      jest.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(2);
      });

      jest.useRealTimers();
    });

    it('should stop auto-refresh when component unmounts', async () => {
      jest.useFakeTimers();
      mockUseAuth.mockReturnValue({
        user: { userType: 'moderator', projectId: 'project-123' }
      });

      const { unmount } = render(<InteractionLogsViewer {...mockProps} autoRefresh={true} />);

      expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(1);

      unmount();

      // Fast-forward time after unmount
      jest.advanceTimersByTime(60000);

      // Should not have made additional calls
      expect(mockModeratorService.getModeratorLogs).toHaveBeenCalledTimes(1);

      jest.useRealTimers();
    });
  });
});