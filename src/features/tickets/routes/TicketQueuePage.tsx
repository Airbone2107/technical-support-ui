import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from 'contexts/AuthContext';
import { getTickets } from '../api/ticketService';
import { Ticket, TicketFilterParams } from 'types/entities';
import { TicketStatus } from 'types/enums';
import LoadingSpinner from 'components/LoadingSpinner';
import TicketCard from '../components/TicketCard';
import { Box, Typography, Paper, TextField, Select, MenuItem, FormControl, InputLabel, Button, Stack, Tabs, Tab, Pagination } from '@mui/material';

type TabValue = 'assigned' | 'active' | 'onHold' | 'archive' | 'unassigned' | 'all';

const TICKET_PAGE_SIZE = 10;

const TicketQueuePage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilters, setSearchFilters] = useState<{ searchQuery?: string, priority?: string, statuses?: string[] }>({});
  
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const isAgent = user?.role.includes('Agent');
  const isTicketManager = hasPermission('tickets:assign_to_group');

  const agentTabs: { label: string; value: TabValue }[] = [
    { label: 'Assigned to Me', value: 'assigned' },
    { label: 'Active in My Groups', value: 'active' },
    { label: 'On Hold in My Groups', value: 'onHold' },
    { label: 'Archived in My Groups', value: 'archive' },
  ];

  const managerTabs: { label: string; value: TabValue }[] = [
    { label: 'Unassigned', value: 'unassigned' },
    { label: 'All Tickets', value: 'all' },
  ];

  const availableTabs = [
    ...(isAgent ? agentTabs : []),
    ...(isTicketManager ? managerTabs : []),
  ];

  const [activeTab, setActiveTab] = useState<TabValue>(availableTabs[0]?.value || 'assigned');

  const fetchTickets = useCallback(() => {
    setLoading(true);

    let tabParams: TicketFilterParams = {};
    switch (activeTab) {
      case 'assigned':
        tabParams = { myTicket: true, statuses: [TicketStatus.Open, TicketStatus.InProgress, TicketStatus.OnHold] };
        break;
      case 'active':
        tabParams = { myGroupTicket: true, statuses: [TicketStatus.Open, TicketStatus.InProgress] };
        break;
      case 'onHold':
        tabParams = { myGroupTicket: true, statuses: [TicketStatus.OnHold] };
        break;
      case 'archive':
        tabParams = { myGroupTicket: true, statuses: [TicketStatus.Resolved, TicketStatus.Closed] };
        break;
      case 'unassigned':
        tabParams = { unassignedToGroupOnly: true };
        break;
      case 'all':
        tabParams = {};
        break;
    }

    const finalParams: TicketFilterParams = {
      ...searchFilters,
      ...tabParams,
      pageNumber: page,
      pageSize: TICKET_PAGE_SIZE,
    };

    getTickets(finalParams)
      .then(res => {
          if (res.succeeded) {
              setTickets(res.data.items);
              setTotalCount(res.data.totalCount);
          } else {
              setTickets([]);
              setTotalCount(0);
          }
      })
      .catch(err => {
        console.error("Error fetching tickets:", err);
        setTickets([]);
        setTotalCount(0);
      })
      .finally(() => setLoading(false));
  }, [activeTab, searchFilters, page]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | any) => {
    const { name, value } = e.target;
    setPage(1); // Reset page on filter change
    setSearchFilters(prev => ({ ...prev, [name]: value === "" ? undefined : value }));
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: TabValue) => {
    setActiveTab(newValue);
    setSearchFilters({});
    setPage(1);
  };

  const handleSearch = () => {
    if (page !== 1) {
        setPage(1);
    } else {
        fetchTickets();
    }
  };

  const resetFilters = () => {
    setSearchFilters({});
    setPage(1);
  };

  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>Ticket Queue</Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable">
          {availableTabs.map(tab => (
            <Tab key={tab.value} label={tab.label} value={tab.value} />
          ))}
        </Tabs>
      </Box>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
          <TextField 
            name="searchQuery" 
            label="Search by Keyword/ID" 
            variant="outlined"
            size="small"
            fullWidth
            value={searchFilters.searchQuery || ''} 
            onChange={handleFilterChange} 
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>Priority</InputLabel>
            <Select name="priority" value={searchFilters.priority || ''} label="Priority" onChange={handleFilterChange}>
              <MenuItem value="">All Priorities</MenuItem>
              <MenuItem value="Low">Low</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="High">High</MenuItem>
            </Select>
          </FormControl>

          {isTicketManager && activeTab === 'all' && (
             <FormControl size="small" fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                name="statuses"
                multiple
                value={searchFilters.statuses || []}
                label="Status"
                onChange={handleFilterChange}
                renderValue={(selected) => (selected as string[]).join(', ')}
              >
                {Object.values(TicketStatus).map(s => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <Button onClick={handleSearch} variant="contained">Search</Button>
          <Button onClick={resetFilters} variant="outlined">Reset</Button>
        </Stack>
      </Paper>

      {loading ? (
        <LoadingSpinner message="Loading ticket queue..." />
      ) : (
        <>
            <Stack spacing={2}>
            {tickets.length > 0 ? (
                tickets.map(t => <TicketCard key={t.ticketId} ticket={t} />)
            ) : (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography>No tickets found matching your criteria.</Typography>
                </Paper>
            )}
            </Stack>

            {totalCount > TICKET_PAGE_SIZE && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, pb: 2 }}>
                <Pagination
                count={Math.ceil(totalCount / TICKET_PAGE_SIZE)}
                page={page}
                onChange={handlePageChange}
                color="primary"
                />
            </Box>
            )}
        </>
      )}
    </Box>
  );
};

export default TicketQueuePage; 