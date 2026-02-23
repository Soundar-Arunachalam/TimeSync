/**
 * timerEngine.js — Server-authoritative timer state machine
 *
 * COUNTDOWN MODE: Timer counts DOWN from contest.durationMs + bonuses to 0.
 * The server is the single source of truth. Client clocks are NEVER trusted.
 */

/**
 * Compute the current elapsed milliseconds for a team (how much time has been consumed)
 */
export function computeElapsedMs(team) {
    if (team.timerState === 'RUNNING' && team.lastStartedAt) {
        return team.accumulatedMs + (Date.now() - Number(team.lastStartedAt));
    }
    return team.accumulatedMs;
}

/**
 * Compute remaining milliseconds (countdown value)
 * remaining = (durationMs + groupBonusMs + team.bonusMs) - elapsed
 */
export function computeRemainingMs(team, contest) {
    const totalMs = contest.durationMs + contest.groupBonusMs + team.bonusMs;
    const elapsed = computeElapsedMs(team);
    return Math.max(0, totalMs - elapsed);
}

/**
 * Build the timer sync payload that gets broadcast to all clients
 */
export function buildTimerPayload(team, contest) {
    const elapsedMs = computeElapsedMs(team);
    const totalMs = contest.durationMs + contest.groupBonusMs + team.bonusMs;
    const remainingMs = Math.max(0, totalMs - elapsedMs);

    return {
        teamId: team.id,
        teamName: team.name,
        state: team.timerState,
        elapsedMs,
        remainingMs,
        totalMs,
        durationMs: contest.durationMs,
        groupBonusMs: contest.groupBonusMs,
        bonusMs: team.bonusMs,
        accumulatedMs: team.accumulatedMs,
        lastStartedAt: team.lastStartedAt ? Number(team.lastStartedAt) : null,
        serverTime: Date.now()
    };
}

/**
 * IDLE → ENABLED (Creator enables the start button)
 */
export async function enableStart(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.timerState !== 'IDLE') {
        throw new Error(`Cannot enable start: timer is in ${team.timerState} state`);
    }
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'ENABLED' }
    });
}

/**
 * ENABLED → RUNNING (Contestant clicks Start)
 */
export async function startTimer(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.timerState !== 'ENABLED') {
        throw new Error(`Cannot start: timer is in ${team.timerState} state`);
    }
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'RUNNING', lastStartedAt: BigInt(Date.now()) }
    });
}

/**
 * RUNNING → PAUSED (Creator pauses)
 */
export async function pauseTimer(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.timerState !== 'RUNNING') {
        throw new Error(`Cannot pause: timer is in ${team.timerState} state`);
    }
    const elapsed = computeElapsedMs(team);
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'PAUSED', accumulatedMs: elapsed, lastStartedAt: null }
    });
}

/**
 * PAUSED → RUNNING (Creator resumes)
 */
export async function resumeTimer(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.timerState !== 'PAUSED') {
        throw new Error(`Cannot resume: timer is in ${team.timerState} state`);
    }
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'RUNNING', lastStartedAt: BigInt(Date.now()) }
    });
}

/**
 * RUNNING | PAUSED → STOPPED (Creator stops)
 */
export async function stopTimer(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    if (team.timerState !== 'RUNNING' && team.timerState !== 'PAUSED') {
        throw new Error(`Cannot stop: timer is in ${team.timerState} state`);
    }
    const elapsed = computeElapsedMs(team);
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'STOPPED', accumulatedMs: elapsed, lastStartedAt: null }
    });
}

/**
 * ANY → IDLE (Creator resets, zeroes everything)
 */
export async function resetTimer(prisma, teamId) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    return prisma.team.update({
        where: { id: teamId },
        data: { timerState: 'IDLE', accumulatedMs: 0, lastStartedAt: null }
    });
}

/**
 * Add individual bonus time to a team
 */
export async function addBonusTime(prisma, teamId, bonusMinutes) {
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw new Error('Team not found');
    const addMs = Math.round(bonusMinutes * 60 * 1000);
    return prisma.team.update({
        where: { id: teamId },
        data: { bonusMs: team.bonusMs + addMs }
    });
}

/**
 * Add group bonus time to contest (all teams)
 */
export async function addGroupBonusTime(prisma, contestId, bonusMinutes) {
    const contest = await prisma.contest.findUnique({ where: { id: contestId } });
    if (!contest) throw new Error('Contest not found');
    const addMs = Math.round(bonusMinutes * 60 * 1000);
    return prisma.contest.update({
        where: { id: contestId },
        data: { groupBonusMs: contest.groupBonusMs + addMs }
    });
}

/**
 * Edit contest duration
 */
export async function editDuration(prisma, contestId, newDurationMs) {
    const contest = await prisma.contest.findUnique({ where: { id: contestId } });
    if (!contest) throw new Error('Contest not found');
    return prisma.contest.update({
        where: { id: contestId },
        data: { durationMs: newDurationMs }
    });
}

/**
 * Check if timer has expired (remaining <= 0) and auto-stop if needed
 */
export async function checkAutoStop(prisma, team, contest) {
    if (team.timerState !== 'RUNNING') return null;
    const remaining = computeRemainingMs(team, contest);
    if (remaining <= 0) {
        const totalMs = contest.durationMs + contest.groupBonusMs + team.bonusMs;
        return prisma.team.update({
            where: { id: team.id },
            data: { timerState: 'STOPPED', accumulatedMs: totalMs, lastStartedAt: null }
        });
    }
    return null;
}
