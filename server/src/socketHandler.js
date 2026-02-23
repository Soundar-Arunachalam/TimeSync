import { socketAuthMiddleware } from './middleware/auth.js';
import {
    enableStart, startTimer, pauseTimer,
    resumeTimer, stopTimer, resetTimer,
    addBonusTime, addGroupBonusTime, editDuration,
    buildTimerPayload, checkAutoStop
} from './timerEngine.js';

/**
 * Setup all Socket.IO event handlers
 */
export function setupSocketHandlers(io, prisma) {
    io.use(socketAuthMiddleware);

    io.on('connection', (socket) => {
        const user = socket.user;
        console.log(`🔌 Connected: ${user.role} — ${user.id}`);

        // ——— Room Joining ———

        if (user.role === 'creator') {
            socket.on('contest:join', async (contestId) => {
                const contest = await prisma.contest.findUnique({ where: { id: contestId } });
                if (contest && contest.creatorId === user.id) {
                    socket.join(`contest:${contestId}`);
                    console.log(`📋 Creator joined contest room: ${contestId}`);
                    const teams = await prisma.team.findMany({ where: { contestId } });
                    const payloads = teams.map(t => buildTimerPayload(t, contest));
                    socket.emit('timer:fullSync', { teams: payloads, contest: { durationMs: contest.durationMs, groupBonusMs: contest.groupBonusMs } });
                }
            });
        }

        if (user.role === 'team') {
            const contestId = user.contestId;
            socket.join(`contest:${contestId}`);
            socket.join(`team:${user.id}`);
            console.log(`👥 Team "${user.teamName}" joined contest room: ${contestId}`);
            (async () => {
                const team = await prisma.team.findUnique({ where: { id: user.id }, include: { contest: true } });
                if (team) {
                    socket.emit('timer:sync', buildTimerPayload(team, team.contest));
                }
            })();
        }

        // ——— Timer Actions (require contest lookup for each) ———

        socket.on('timer:enable', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await enableStart(prisma, teamId);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('timer:start', async () => {
            if (user.role !== 'team') return;
            try {
                const team = await startTimer(prisma, user.id);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${user.id}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId: user.id, error: err.message }); }
        });

        socket.on('timer:pause', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await pauseTimer(prisma, teamId);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('timer:resume', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await resumeTimer(prisma, teamId);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('timer:stop', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await stopTimer(prisma, teamId);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('timer:reset', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await resetTimer(prisma, teamId);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        // ——— Bonus Time ———

        socket.on('timer:addBonus', async ({ teamId, minutes }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await addBonusTime(prisma, teamId, minutes);
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                const payload = buildTimerPayload(team, contest);
                io.to(`contest:${team.contestId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('timer:sync', payload);
                io.to(`team:${teamId}`).emit('contest:notification', {
                    type: 'bonus',
                    message: `+${minutes} minute${minutes !== 1 ? 's' : ''} added to your timer!`
                });
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('contest:addGroupBonus', async ({ contestId, minutes }) => {
            if (user.role !== 'creator') return;
            try {
                const contest = await addGroupBonusTime(prisma, contestId, minutes);
                // Resync all teams
                const teams = await prisma.team.findMany({ where: { contestId } });
                for (const t of teams) {
                    const payload = buildTimerPayload(t, contest);
                    io.to(`contest:${contestId}`).emit('timer:sync', payload);
                    io.to(`team:${t.id}`).emit('timer:sync', payload);
                }
                io.to(`contest:${contestId}`).emit('contest:notification', {
                    type: 'groupBonus',
                    message: `+${minutes} minute${minutes !== 1 ? 's' : ''} added to ALL teams!`
                });
            } catch (err) { socket.emit('timer:error', { error: err.message }); }
        });

        // ——— Edit Duration ———

        socket.on('contest:editDuration', async ({ contestId, durationMs }) => {
            if (user.role !== 'creator') return;
            try {
                const contest = await editDuration(prisma, contestId, durationMs);
                const teams = await prisma.team.findMany({ where: { contestId } });
                for (const t of teams) {
                    const payload = buildTimerPayload(t, contest);
                    io.to(`contest:${contestId}`).emit('timer:sync', payload);
                    io.to(`team:${t.id}`).emit('timer:sync', payload);
                }
                io.to(`contest:${contestId}`).emit('contest:notification', {
                    type: 'durationEdit',
                    message: `Contest duration updated to ${formatDurationMsg(durationMs)}`
                });
                io.to(`contest:${contestId}`).emit('contest:durationUpdated', {
                    durationMs: contest.durationMs,
                    groupBonusMs: contest.groupBonusMs
                });
            } catch (err) { socket.emit('timer:error', { error: err.message }); }
        });

        // ——— Team Management ———

        socket.on('team:delete', async ({ teamId }) => {
            if (user.role !== 'creator') return;
            try {
                const team = await prisma.team.findUnique({ where: { id: teamId } });
                if (!team) throw new Error('Team not found');
                await prisma.team.delete({ where: { id: teamId } });
                io.to(`contest:${team.contestId}`).emit('team:removed', { teamId });
                io.to(`team:${teamId}`).emit('team:kicked', { message: 'You have been removed from this contest.' });
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('team:edit', async ({ teamId, name, email }) => {
            if (user.role !== 'creator') return;
            try {
                const data = {};
                if (name) data.name = name;
                if (email) data.email = email;
                const team = await prisma.team.update({ where: { id: teamId }, data });
                const contest = await prisma.contest.findUnique({ where: { id: team.contestId } });
                io.to(`contest:${team.contestId}`).emit('team:updated', {
                    teamId: team.id,
                    name: team.name,
                    email: team.email
                });
            } catch (err) { socket.emit('timer:error', { teamId, error: err.message }); }
        });

        socket.on('disconnect', () => {
            console.log(`❌ Disconnected: ${user.role} — ${user.id}`);
        });
    });

    // ——— Heartbeat: sync running timers + auto-stop expired ones ———
    setInterval(async () => {
        try {
            const runningTeams = await prisma.team.findMany({
                where: { timerState: 'RUNNING' },
                include: { contest: true }
            });
            for (const team of runningTeams) {
                // Check auto-stop (countdown reached 0)
                const stopped = await checkAutoStop(prisma, team, team.contest);
                const t = stopped || team;
                const payload = buildTimerPayload(t, team.contest);
                io.to(`contest:${t.contestId}`).emit('timer:sync', payload);
                io.to(`team:${t.id}`).emit('timer:sync', payload);
                if (stopped) {
                    io.to(`team:${t.id}`).emit('contest:notification', {
                        type: 'autoStop',
                        message: '⏰ Time is up! Your timer has been automatically stopped.'
                    });
                }
            }
        } catch (err) {
            console.error('Heartbeat error:', err);
        }
    }, 1000);
}

function formatDurationMsg(ms) {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const parts = [];
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    if (s) parts.push(`${s}s`);
    return parts.join(' ') || '0s';
}
