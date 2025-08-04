import React, { useState, useEffect, useCallback } from 'react';
import { getGroups, createGroup, getGroupMembers, addGroupMember, removeGroupMember, getAssignableUsers } from '../api/groupService';
import { Group, UserDetail } from 'types/entities';
import LoadingSpinner from 'components/LoadingSpinner';
import {
  Grid, Paper, Typography, List, ListItem, ListItemButton, ListItemText, Divider, Box, TextField, Button,
  TableContainer, Table, TableHead, TableBody, TableRow, TableCell, IconButton, FormControl, Select, MenuItem, InputLabel, Stack
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';

const GroupManagementPage: React.FC = () => {
    const [groups, setGroups] = useState<Group[]>([]);
    const [assignableUsers, setAssignableUsers] = useState<UserDetail[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
    const [members, setMembers] = useState<UserDetail[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [userToAdd, setUserToAdd] = useState('');

    const fetchGroups = useCallback(() => {
        setLoading(true);
        getGroups().then(res => res.succeeded && setGroups(res.data)).finally(() => setLoading(false));
    }, []);

    const fetchAssignableUsers = useCallback(() => {
        getAssignableUsers().then(res => {
            if (res.succeeded) {
                setAssignableUsers(res.data.filter(u => u.roles.includes('Agent') || u.roles.includes('Manager')));
            }
        });
    }, []);

    useEffect(() => {
        fetchGroups();
        fetchAssignableUsers();
    }, [fetchGroups, fetchAssignableUsers]);

    const handleSelectGroup = (group: Group) => {
        setSelectedGroup(group);
        setLoadingDetails(true);
        getGroupMembers(group.groupId).then(res => res.succeeded && setMembers(res.data)).finally(() => setLoadingDetails(false));
    };

    const handleCreateGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGroupName.trim()) return;
        await createGroup({ name: newGroupName });
        setNewGroupName('');
        fetchGroups();
    };

    const handleAddMember = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedGroup || !userToAdd) return;
        await addGroupMember(selectedGroup.groupId, { userId: userToAdd });
        setUserToAdd('');
        handleSelectGroup(selectedGroup); // Refresh members
    };

    const handleRemoveMember = async (userId: string) => {
        if (!selectedGroup || !window.confirm('Bạn có chắc muốn xóa thành viên này?')) return;
        await removeGroupMember(selectedGroup.groupId, userId);
        handleSelectGroup(selectedGroup); // Refresh members
    };

    if (loading) return <LoadingSpinner />;

    return (
        <Paper sx={{ p: 2 }}>
            <Typography variant="h4" gutterBottom>Group Management</Typography>
            <Grid container spacing={3}>
                <Grid
                    size={{
                        xs: 12,
                        md: 4
                    }}>
                    <Typography variant="h6">Support Groups</Typography>
                    <List component="nav">
                        {groups.map(g => (
                            <ListItemButton key={g.groupId} selected={selectedGroup?.groupId === g.groupId} onClick={() => handleSelectGroup(g)}>
                                <ListItemText primary={g.name} />
                            </ListItemButton>
                        ))}
                    </List>
                    <Divider sx={{ my: 2 }} />
                    <Box component="form" onSubmit={handleCreateGroup} sx={{ p: 1 }}>
                        <Typography variant="subtitle1">Create New Group</Typography>
                        <TextField fullWidth label="Group Name" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} margin="normal" size="small" />
                        <Button type="submit" fullWidth variant="contained">Create</Button>
                    </Box>
                </Grid>
                <Grid
                    size={{
                        xs: 12,
                        md: 8
                    }}>
                    {selectedGroup ? (
                        <>
                            <Typography variant="h6">Members of {selectedGroup.name}</Typography>
                            {loadingDetails ? <LoadingSpinner /> : (
                                <>
                                    <TableContainer sx={{ mt: 2 }}>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>Name</TableCell>
                                                    <TableCell>Email</TableCell>
                                                    <TableCell>Action</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {members.map(m => (
                                                    <TableRow key={m.id}>
                                                        <TableCell>{m.displayName}</TableCell>
                                                        <TableCell>{m.email}</TableCell>
                                                        <TableCell>
                                                            <IconButton color="error" onClick={() => handleRemoveMember(m.id)}><DeleteIcon /></IconButton>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                    <Divider sx={{ my: 3 }} />
                                    <Box component="form" onSubmit={handleAddMember}>
                                        <Typography variant="subtitle1">Add Member</Typography>
                                        <Stack direction="row" spacing={1} alignItems="center" mt={1}>
                                            <FormControl fullWidth size="small">
                                                <InputLabel>Select User</InputLabel>
                                                <Select value={userToAdd} label="Select User" onChange={e => setUserToAdd(e.target.value)}>
                                                    {assignableUsers.filter(u => !members.some(m => m.id === u.id)).map(u => <MenuItem key={u.id} value={u.id}>{u.displayName}</MenuItem>)}
                                                </Select>
                                            </FormControl>
                                            <Button type="submit" variant="contained">Add</Button>
                                        </Stack>
                                    </Box>
                                </>
                            )}
                        </>
                    ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'text.secondary' }}>
                            <Typography>Select a group to manage its members</Typography>
                        </Box>
                    )}
                </Grid>
            </Grid>
        </Paper>
    );
};

export default GroupManagementPage; 