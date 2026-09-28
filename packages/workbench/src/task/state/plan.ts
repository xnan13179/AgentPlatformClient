import * as engine from '../../../../domain/plan.mjs';
import type {ExecutionPlan,ExecutionMode} from '../../../../contracts/src/execution';
import type {Job} from './taskModel';
export const createPlan=engine.createPlan as (scope:string[],mode?:ExecutionMode,duration?:number)=>ExecutionPlan;
export const recoverPlan=engine.recoverPlan as (plan:ExecutionPlan)=>ExecutionPlan;
export const advancePlan=engine.advancePlan as (plan:ExecutionPlan,seconds:number)=>ExecutionPlan;
export const startPlan=engine.startPlan as (plan:ExecutionPlan)=>ExecutionPlan;
export const controlPlan=engine.controlPlan as (plan:ExecutionPlan,action:'pause'|'cancel')=>ExecutionPlan;
export const planToJob=engine.planToJob as (plan:ExecutionPlan)=>Job;
