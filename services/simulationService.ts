import { SQLiteDatabase } from 'expo-sqlite';
import { workoutService } from './workoutService';
import { localDbService } from './localDbService';
import { logService, LogSubmissionPayload } from './logService';
import { syncService } from './syncService';
import { subDays, format, addDays } from 'date-fns';

export interface SimulationProgress {
    currentDay: number;
    totalDays: number;
    status: string;
    isCompleted: boolean;
}

export const simulationService = {
    simulateThreeWeeks: async (
        db: SQLiteDatabase,
        onProgress: (progress: SimulationProgress) => void
    ) => {
        console.log('[simulationService] Starting 3-week E2E simulation...');
        const totalDays = 21;
        const today = new Date();
        const startDate = subDays(today, totalDays);

        for (let i = 0; i < totalDays; i++) {
            const simDate = addDays(startDate, i);
            const dateStr = format(simDate, 'yyyy-MM-dd');

            onProgress({
                currentDay: i + 1,
                totalDays,
                status: `Simulating ${dateStr}...`,
                isCompleted: false
            });

            try {
                // 1. Get the plan locally once or refresh if needed
                const plan = await localDbService.getActiveWorkoutPlan(db);
                if (!plan) {
                    console.log(`[simulationService] Day ${i + 1}: No active plan found to simulate.`);
                    continue;
                }

                // 2. Determine which Week and Day this simulated date corresponds to
                const planData = plan.planJson || plan;
                const startDate = new Date(plan.startDate || planData.startDate || subDays(new Date(), totalDays).toISOString());

                // Calculate days from plan start to the SIMULATED date
                const diffTime = simDate.getTime() - startDate.getTime();
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays < 0) {
                    console.log(`[simulationService] Day ${i + 1}: Sim date ${dateStr} is before plan start. Skipping.`);
                    continue;
                }

                const weekNumber = Math.floor(diffDays / 7) + 1;
                const dayNumber = (diffDays % 7) + 1;

                // 3. Find the session for this specific Week/Day
                const week = (planData.weeks || []).find((w: any) => w.week === weekNumber);
                if (!week) {
                    console.log(`[simulationService] Day ${i + 1}: Week ${weekNumber} not found in plan.`);
                    continue;
                }

                const session = (week.sessions || []).find((s: any) => s.day === dayNumber);

                if (session && !session.rest) {
                    console.log(`[simulationService] Day ${i + 1}: Found scheduled workout: ${session.focus || 'Active'} (Week ${weekNumber} Day ${dayNumber})`);

                    // 4. Generate Completion Payload
                    const payload: LogSubmissionPayload = {
                        planId: plan.id,
                        week: weekNumber,
                        day: dayNumber,
                        startedAt: new Date(simDate.getTime() - 60 * 60 * 1000).toISOString(),
                        completedAt: simDate.toISOString(),
                        exercises: (session.exercises || []).map((ex: any) => {
                            const baseReps = parseInt(ex.reps as any) || 10;
                            const numSets = typeof ex.sets === 'number' ? ex.sets : 1;
                            const baseWeight = typeof ex.weight === 'number' ? ex.weight : (20 + Math.floor(Math.random() * 40));

                            return {
                                exerciseId: ex.exerciseId,
                                sets: Array.from({ length: numSets > 0 ? numSets : 1 }).map((_, idx) => ({
                                    setIndex: idx,
                                    weight: baseWeight >= 0 ? baseWeight : 20,
                                    reps: baseReps > 0 ? baseReps : 10,
                                    rpe: 8
                                }))
                            };
                        })
                    };

                    // 5. Submit Session to Backend
                    try {
                        await logService.submitSession(payload, db);
                        console.log(`[simulationService] Day ${i + 1}: Session submitted successfully for ${dateStr}`);
                    } catch (submitError: any) {
                        console.error(`[simulationService] Day ${i + 1}: Submission Failed for ${dateStr}:`, submitError.message);
                    }
                } else {
                    console.log(`[simulationService] Day ${i + 1}: Rest day or no session for ${dateStr}`);
                }

                // Periodic small delay to avoid hammering the backend too hard
                if (i % 3 === 0) await new Promise(resolve => setTimeout(resolve, 100));

            } catch (error: any) {
                console.error(`[simulationService] Day ${i + 1} processing error:`, error.message);
            }
        }

        // 6. FINAL HANDSHAKE: Pull the backend's recalculated truth (streaks, totals, etc.)
        try {
            console.log('[simulationService] Simulation loop finished. Triggering final sync...');
            await syncService.syncAll(db, undefined, true); // Lite sync triggers all needed metrics
        } catch (syncError) {
            console.error('[simulationService] Final sync failed:', syncError);
        }

        onProgress({
            currentDay: totalDays,
            totalDays,
            status: 'Simulation Completed!',
            isCompleted: true
        });

        console.log('[simulationService] 3-week E2E simulation finished.');
    }
};
