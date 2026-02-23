import { Router } from 'express';
import { authMiddleware, creatorOnly } from '../middleware/auth.js';
import { sendInviteEmail } from '../emailService.js';
import { buildTimerPayload } from '../timerEngine.js';

const router = Router();

/**
 * POST /api/contests — Create a new contest (with duration)
 */
router.post('/', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const { name, hours, minutes, seconds } = req.body;
        if (!name) return res.status(400).json({ error: 'Contest name is required' });

        const h = parseInt(hours) || 0;
        const m = parseInt(minutes) || 0;
        const s = parseInt(seconds) || 0;
        const durationMs = (h * 3600 + m * 60 + s) * 1000;

        if (durationMs <= 0) {
            return res.status(400).json({ error: 'Duration must be greater than 0' });
        }

        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.create({
            data: { name, durationMs, creatorId: req.user.id }
        });

        res.status(201).json(contest);
    } catch (err) {
        console.error('Create contest error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * GET /api/contests — List creator's contests
 */
router.get('/', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const prisma = req.app.get('prisma');
        const contests = await prisma.contest.findMany({
            where: { creatorId: req.user.id },
            include: { teams: true },
            orderBy: { createdAt: 'desc' }
        });
        res.json(contests);
    } catch (err) {
        console.error('List contests error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * GET /api/contests/:id — Get contest details with teams
 */
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.findUnique({
            where: { id: req.params.id },
            include: {
                teams: true,
                creator: { select: { id: true, name: true, email: true } }
            }
        });

        if (!contest) return res.status(404).json({ error: 'Contest not found' });

        if (req.user.role === 'creator' && contest.creatorId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }
        if (req.user.role === 'team' && req.user.contestId !== contest.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const teamsWithElapsed = contest.teams.map(team => ({
            ...team,
            elapsedMs: computeElapsed(team),
            remainingMs: computeRemaining(team, contest),
            totalMs: contest.durationMs + contest.groupBonusMs + team.bonusMs,
            lastStartedAt: team.lastStartedAt ? Number(team.lastStartedAt) : null
        }));

        res.json({
            ...contest,
            teams: teamsWithElapsed
        });
    } catch (err) {
        console.error('Get contest error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/contests/:id/invite — Invite a team (with duplicate prevention)
 */
router.post('/:id/invite', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const { teamName, email, smtpEmail, smtpPass } = req.body;
        if (!teamName || !email) {
            return res.status(400).json({ error: 'Team name and email are required' });
        }

        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.findUnique({ where: { id: req.params.id } });
        if (!contest || contest.creatorId !== req.user.id) {
            return res.status(404).json({ error: 'Contest not found' });
        }

        // ——— Duplicate prevention: unique email per contest ———
        const existing = await prisma.team.findFirst({
            where: { contestId: contest.id, email: email.toLowerCase().trim() }
        });
        if (existing) {
            return res.status(409).json({
                error: `"${email}" has already been invited to this contest (Team: "${existing.name}")`
            });
        }

        // Save SMTP creds if provided
        let creator = await prisma.creator.findUnique({ where: { id: req.user.id } });
        if (smtpEmail && smtpPass) {
            creator = await prisma.creator.update({
                where: { id: req.user.id },
                data: { smtpEmail, smtpPass }
            });
        }

        const team = await prisma.team.create({
            data: { name: teamName, email: email.toLowerCase().trim(), contestId: contest.id }
        });

        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
        const joinUrl = `${clientUrl}/#/join/${team.joinToken}`;

        let emailSent = false;
        if (creator.smtpEmail && creator.smtpPass) {
            try {
                await sendInviteEmail({
                    to: email, teamName, contestName: contest.name, joinUrl,
                    smtpEmail: creator.smtpEmail, smtpPass: creator.smtpPass
                });
                emailSent = true;
            } catch (emailErr) {
                console.warn('Email failed:', emailErr.message);
            }
        }

        const io = req.app.get('io');
        io.to(`contest:${contest.id}`).emit('team:added', {
            ...team,
            lastStartedAt: team.lastStartedAt ? Number(team.lastStartedAt) : null,
            elapsedMs: 0,
            remainingMs: contest.durationMs + contest.groupBonusMs,
            totalMs: contest.durationMs + contest.groupBonusMs
        });

        res.status(201).json({
            team: {
                ...team,
                lastStartedAt: team.lastStartedAt ? Number(team.lastStartedAt) : null,
                elapsedMs: 0
            },
            joinUrl,
            emailSent
        });
    } catch (err) {
        console.error('Invite error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/contests/:id/teams/:teamId/resend-email — Resend invite email
 */
router.post('/:id/teams/:teamId/resend-email', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.findUnique({ where: { id: req.params.id } });
        if (!contest || contest.creatorId !== req.user.id) {
            return res.status(404).json({ error: 'Contest not found' });
        }
        const team = await prisma.team.findUnique({ where: { id: req.params.teamId } });
        if (!team || team.contestId !== contest.id) {
            return res.status(404).json({ error: 'Team not found' });
        }
        const creator = await prisma.creator.findUnique({ where: { id: req.user.id } });
        if (!creator.smtpEmail || !creator.smtpPass) {
            return res.status(400).json({ error: 'SMTP credentials not configured. Please set them in Email Settings.' });
        }

        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
        const joinUrl = `${clientUrl}/#/join/${team.joinToken}`;

        await sendInviteEmail({
            to: team.email, teamName: team.name, contestName: contest.name, joinUrl,
            smtpEmail: creator.smtpEmail, smtpPass: creator.smtpPass
        });

        res.json({ success: true, message: 'Invite email re-sent' });
    } catch (err) {
        console.error('Resend email error:', err);
        res.status(500).json({ error: err.message || 'Failed to send email' });
    }
});

/**
 * DELETE /api/contests/:id/teams/:teamId — Delete a team
 */
router.delete('/:id/teams/:teamId', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.findUnique({ where: { id: req.params.id } });
        if (!contest || contest.creatorId !== req.user.id) {
            return res.status(404).json({ error: 'Contest not found' });
        }
        const team = await prisma.team.findUnique({ where: { id: req.params.teamId } });
        if (!team || team.contestId !== contest.id) {
            return res.status(404).json({ error: 'Team not found' });
        }

        await prisma.team.delete({ where: { id: req.params.teamId } });

        const io = req.app.get('io');
        io.to(`contest:${contest.id}`).emit('team:removed', { teamId: req.params.teamId });
        io.to(`team:${req.params.teamId}`).emit('team:kicked', { message: 'You have been removed from this contest.' });

        res.json({ success: true });
    } catch (err) {
        console.error('Delete team error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * PUT /api/contests/:id/teams/:teamId — Edit team details
 */
router.put('/:id/teams/:teamId', authMiddleware, creatorOnly, async (req, res) => {
    try {
        const { name, email } = req.body;
        const prisma = req.app.get('prisma');
        const contest = await prisma.contest.findUnique({ where: { id: req.params.id } });
        if (!contest || contest.creatorId !== req.user.id) {
            return res.status(404).json({ error: 'Contest not found' });
        }

        const data = {};
        if (name) data.name = name;
        if (email) data.email = email.toLowerCase().trim();

        const team = await prisma.team.update({ where: { id: req.params.teamId }, data });

        const io = req.app.get('io');
        io.to(`contest:${contest.id}`).emit('team:updated', {
            teamId: team.id, name: team.name, email: team.email
        });

        res.json(team);
    } catch (err) {
        console.error('Edit team error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

function computeElapsed(team) {
    if (team.timerState === 'RUNNING' && team.lastStartedAt) {
        return team.accumulatedMs + (Date.now() - Number(team.lastStartedAt));
    }
    return team.accumulatedMs;
}

function computeRemaining(team, contest) {
    const totalMs = contest.durationMs + contest.groupBonusMs + team.bonusMs;
    return Math.max(0, totalMs - computeElapsed(team));
}

export default router;
