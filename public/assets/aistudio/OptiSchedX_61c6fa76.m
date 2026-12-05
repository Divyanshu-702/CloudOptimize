clc; clear; close all;

%% ====================================================================
%  OPTISCHED-X : HYBRID HCF + SJF + ROUND ROBIN CLOUD TASK SCHEDULER
%  Algorithms : FCFS, SJF, Round Robin, Hybrid (HCF+SJF+RR, speed & cost aware)
%  ====================================================================
outDir = 'results';
if ~exist(outDir,'dir'), mkdir(outDir); end

%% 1. WORKLOAD (20 tasks)
ET  = [8 6 4 8 10 6 8 4 10 6 12 8 4 6 10 8 4 12 6 10];   % execution length
HCF = [3 5 2 4 1 5 3 2 4 1 5 3 2 4 1 5 2 3 4 1];         % criticality 1..5
T = make_tasks(ET, HCF);
nTasks = numel(ET);

%% 2. VIRTUAL MACHINES (10 heterogeneous)
V.Speed = [3 3 2 2 2 2 1 1 1 1];
V.Rate  = [9 9 5 5 5 5 2 2 2 2];      % cost/time unit (faster = pricier per work)
S = [5 5 4 5 4 4 3 3 3 2];
U = [5 4 5 4 4 4 4 3 3 3];
F = [5 5 4 4 4 3 3 3 2 2];
V.Priority = S + U + F;
V.m = numel(V.Speed);

quantum = 2;
opts = default_opts();
opts.quantum = quantum;

%% 3. RUN THE FOUR MAIN ALGORITHMS
R_FCFS   = schedule_basic(T, V, 'FCFS');
R_SJF    = schedule_basic(T, V, 'SJF');
R_RR     = schedule_rr(T, V, quantum);
R_HYBRID = schedule_hybrid(T, V, opts);

algNames = {'FCFS'; 'SJF'; 'Round Robin'; 'Hybrid'};
Rs = [R_FCFS, R_SJF, R_RR, R_HYBRID];
Results = results_table(algNames, Rs);

disp('==========================================');
disp('          OPTISCHED-X RESULTS');
disp('==========================================');
disp(Results);
writetable(Results, fullfile(outDir,'OptiSchedX_Results.csv'));

%% 4. COMPARISON FIGURE (8 metrics)
fig1 = figure('Name','Performance','Position',[50 50 1400 700]);
panels = {
    'avgWaiting',    'Average Waiting Time',    'Time units'
    'avgTurnaround', 'Average Turnaround Time', 'Time units'
    'avgExecution',  'Average Execution Time',  'Time units'
    'avgResponse',   'Average Response Time',   'Time units'
    'makespan',      'Makespan',                'Time units'
    'utilization',   'Resource Utilization',    '%'
    'totalCost',     'Total Cost',              'Cost units'
    'fairness',      'Fairness (Jain index)',   '0..1, higher = fairer'};
for p = 1:size(panels,1)
    subplot(2,4,p);
    bar_panel([Rs.(panels{p,1})], algNames, panels{p,2}, panels{p,3});
end
sgtitle('OptiSched-X: Scheduling Algorithm Comparison');
save_fig(fig1, fullfile(outDir,'Performance_Comparison.png'));

%% 5. VM UTILIZATION (busy time per VM, all algorithms)
busyMat = vertcat(Rs.busy)';                 % VMs x algorithms
fig2 = figure('Name','VM Utilization');
bar(busyMat);
title('VM Busy Time per Algorithm');
xlabel('Virtual Machine'); ylabel('Busy time');
xticks(1:V.m); xticklabels(compose('M%d',1:V.m));
legend(algNames,'Location','best'); grid on;
save_fig(fig2, fullfile(outDir,'VM_Utilization.png'));

%% 6. GANTT CHARTS (red border = HCF high-tier task)
fig3 = plot_gantt(R_HYBRID, T, V.m, 'Gantt - Hybrid (red border = high criticality)');
save_fig(fig3, fullfile(outDir,'Gantt_Hybrid.png'));
fig4 = plot_gantt(R_SJF, T, V.m, 'Gantt - SJF (red border = high criticality)');
save_fig(fig4, fullfile(outDir,'Gantt_SJF.png'));

%% 7. HYBRID ALLOCATION TABLE
ord = R_HYBRID.order(:);
Allocation = table((1:nTasks)', ord, T.HCF(ord)', ...
    R_HYBRID.vmAssigned(ord)', R_HYBRID.startTime(ord)', ...
    R_HYBRID.completionTime(ord)', ...
    'VariableNames',{'Sequence','Task','Criticality','VM','StartTime','CompletionTime'});
disp('==========================================');
disp('     HYBRID TASK ALLOCATION');
disp('==========================================');
disp(Allocation);
writetable(Allocation, fullfile(outDir,'Hybrid_Task_Allocation.csv'));

%% 8. ABLATION STUDY (what does each component contribute?)
oA = default_opts(); oA.quantum=quantum; oA.useHCF=false; oA.useRR=false; oA.alpha=0; oA.wTime=1; oA.wCost=0;
oB = default_opts(); oB.quantum=quantum; oB.useHCF=false;
oC = default_opts(); oC.quantum=quantum; oC.useRR=false;
oD = default_opts(); oD.quantum=quantum; oD.wTime=1; oD.wCost=0;
oE = default_opts(); oE.quantum=quantum;

ablNames = {'SJF + EFT (no HCF/RR/cost)'; 'Hybrid - HCF'; 'Hybrid - RR'; ...
            'Hybrid - Cost'; 'Hybrid (full)'};
Ra = [schedule_hybrid(T,V,oA), schedule_hybrid(T,V,oB), schedule_hybrid(T,V,oC), ...
      schedule_hybrid(T,V,oD), schedule_hybrid(T,V,oE)];
Ablation = results_table(ablNames, Ra);
disp('==========================================');
disp('          ABLATION STUDY');
disp('==========================================');
disp(Ablation);
writetable(Ablation, fullfile(outDir,'Ablation_Results.csv'));

fig5 = figure('Name','Ablation','Position',[50 50 1300 450]);
abPanels = {'avgWaiting','Avg Waiting';'makespan','Makespan'; ...
            'totalCost','Total Cost';'avgTurnaroundHigh','High-Tier Turnaround'};
for p = 1:4
    subplot(1,4,p);
    bar_panel([Ra.(abPanels{p,1})], ablNames, abPanels{p,2}, '');
end
sgtitle('Ablation: contribution of each hybrid component');
save_fig(fig5, fullfile(outDir,'Ablation.png'));

%% 9. TIME vs COST TRADEOFF (sweep of wTime, wCost = 1 - wTime)
wGrid = 0.1:0.1:1;
swMake = zeros(size(wGrid)); swCost = swMake; swWait = swMake;
for i = 1:numel(wGrid)
    o = default_opts(); o.quantum = quantum;
    o.wTime = wGrid(i); o.wCost = 1 - wGrid(i);
    r = schedule_hybrid(T, V, o);
    swMake(i) = r.makespan; swCost(i) = r.totalCost; swWait(i) = r.avgWaiting;
end
fig6 = figure('Name','Tradeoff','Position',[50 50 1000 420]);
subplot(1,2,1);
plot(swCost, swMake, '-o','LineWidth',1.5); grid on;
for i = 1:numel(wGrid)
    text(swCost(i), swMake(i), sprintf(' %.1f',wGrid(i)), 'FontSize',8);
end
xlabel('Total cost'); ylabel('Makespan'); title('Makespan vs Cost (labels = wTime)');
subplot(1,2,2);
plot(wGrid, swWait, '-s','LineWidth',1.5); grid on;
xlabel('wTime'); ylabel('Avg waiting'); title('Waiting vs time weight');
save_fig(fig6, fullfile(outDir,'Time_Cost_Tradeoff.png'));

%% 10. SCALABILITY (random workloads, averaged over seeds)
sizes = [20 50 100 200];
nSeeds = 30;
scal = zeros(numel(sizes), 4, 3);   % size x algorithm x {waiting, makespan, cost}
for si = 1:numel(sizes)
    n = sizes(si);
    acc = zeros(nSeeds, 4, 3);
    for s = 1:nSeeds
        rng(s);
        Ts = make_tasks(randi([4 12],1,n), randi(5,1,n));
        Rr = [schedule_basic(Ts,V,'FCFS'), schedule_basic(Ts,V,'SJF'), ...
              schedule_rr(Ts,V,quantum), schedule_hybrid(Ts,V,opts)];
        acc(s,:,1) = [Rr.avgWaiting];
        acc(s,:,2) = [Rr.makespan];
        acc(s,:,3) = [Rr.totalCost];
    end
    scal(si,:,:) = mean(acc,1);
end
fig7 = figure('Name','Scalability','Position',[50 50 1400 420]);
scalTitles = {'Avg Waiting Time','Makespan','Total Cost'};
for k = 1:3
    subplot(1,3,k);
    plot(sizes, scal(:,:,k), '-o','LineWidth',1.5); grid on;
    xlabel('Number of tasks'); title(scalTitles{k});
    legend(algNames,'Location','northwest');
end
sgtitle('Scalability (mean of 30 random workloads)');
save_fig(fig7, fullfile(outDir,'Scalability.png'));

disp('==========================================');
disp('SIMULATION COMPLETED. Files saved in: results/');
disp('==========================================');


%% ====================================================================
%  LOCAL FUNCTIONS
%  ====================================================================

function o = default_opts()
    o.useHCF   = true;    % HCF tiering on/off
    o.useRR    = true;    % round robin for long tasks on/off
    o.wTime    = 0.6;     % weight of finish time in VM score
    o.wCost    = 0.4;     % weight of cost in VM score
    o.alpha    = 0.3;     % VM-priority influence (0 = ignore)
    o.quantum  = 2;
end

function T = make_tasks(ET, HCF)
    T.ET  = ET(:)';
    T.AT  = zeros(1, numel(ET));     % all tasks arrive at t = 0
    T.HCF = HCF(:)';
    T.hcfThreshold = 4;              % criticality >= 4 => high tier
end

% ---------------- FCFS / SJF (non-preemptive, speed-agnostic baseline) ----
function R = schedule_basic(T, V, method)
    n = numel(T.ET); m = V.m;
    switch method
        case 'FCFS', order = 1:n;
        case 'SJF',  [~, order] = sort(T.ET, 'ascend');
        otherwise,   error('Unknown method');
    end
    avail = zeros(1,m);
    startTime = zeros(1,n); comp = zeros(1,n); vmAssigned = zeros(1,n);
    seg = zeros(0,4);
    for k = 1:n
        t = order(k);
        [~, vm] = min(avail);                    % earliest-free VM
        dur = T.ET(t) / V.Speed(vm);
        startTime(t) = avail(vm);
        comp(t) = startTime(t) + dur;
        vmAssigned(t) = vm;
        seg(end+1,:) = [t vm startTime(t) comp(t)]; %#ok<AGROW>
        avail(vm) = comp(t);
    end
    R = calculate_metrics(T, V, vmAssigned, startTime, comp, seg, order);
end

% ---------------- Round Robin (static round-robin assignment + RR per VM) -
function R = schedule_rr(T, V, quantum)
    n = numel(T.ET); m = V.m;
    vmAssigned = mod((1:n)-1, m) + 1;
    startTime = zeros(1,n); comp = zeros(1,n); seg = zeros(0,4);
    for vm = 1:m
        q = find(vmAssigned == vm);
        if isempty(q), continue; end
        [startTime, comp, seg, ~] = run_block([], q, vm, V.Speed, T.ET, ...
                                    quantum, startTime, comp, seg, 0);
    end
    R = calculate_metrics(T, V, vmAssigned, startTime, comp, seg, 1:n);
end

% ---------------- PROPOSED HYBRID ----------------------------------------
%  Step 1: HCF tiering (high-criticality tasks first)
%  Step 2: SJF ordering inside each tier
%  Step 3: VM chosen by weighted (finish time, cost) score x VM-priority factor
%  Step 4: per VM, per tier: short tasks non-preemptive, long tasks Round Robin
function R = schedule_hybrid(T, V, o)
    n = numel(T.ET); m = V.m; ET = T.ET;
    normP = V.Priority / max(V.Priority);

    % ---- Steps 1-2: ordering ----
    if o.useHCF
        highTier = T.HCF >= T.hcfThreshold;
        [~, idx] = sortrows([-double(highTier(:)), ET(:), (1:n)']);
    else
        [~, idx] = sortrows([ET(:), (1:n)']);
    end
    order = idx';

    % ---- Step 3: VM assignment ----
    vmLoad = zeros(1,m);
    vmAssigned = zeros(1,n);
    for k = 1:n
        t = order(k);
        proc   = ET(t) ./ V.Speed;
        finish = vmLoad + proc;
        cost   = proc .* V.Rate;
        score  = (o.wTime * finish / max(finish) + o.wCost * cost / max(cost)) ...
                 .* (1 + o.alpha * (1 - normP));
        [~, vm] = min(score);
        vmAssigned(t) = vm;
        vmLoad(vm) = vmLoad(vm) + proc(vm);
    end

    % ---- Step 4: per-VM execution ----
    medET = median(ET);
    startTime = zeros(1,n); comp = zeros(1,n); seg = zeros(0,4);
    for vm = 1:m
        q = order(vmAssigned(order) == vm);      % keeps tier + SJF order
        if isempty(q), continue; end
        if o.useHCF
            blocks = {q(T.HCF(q) >= T.hcfThreshold), q(T.HCF(q) < T.hcfThreshold)};
        else
            blocks = {q};
        end
        time = 0;
        for b = 1:numel(blocks)
            blk = blocks{b};
            if isempty(blk), continue; end
            if o.useRR
                sT = blk(ET(blk) <= medET);
                lT = blk(ET(blk) >  medET);
            else
                sT = blk; lT = [];
            end
            [startTime, comp, seg, time] = run_block(sT, lT, vm, V.Speed, ET, ...
                                           o.quantum, startTime, comp, seg, time);
        end
    end
    R = calculate_metrics(T, V, vmAssigned, startTime, comp, seg, order);
end

% ---------------- Execute a block: short = FCFS-style, long = RR ----------
function [startTime, comp, seg, time] = run_block(shortT, longT, vm, Speed, ET, ...
                                         quantum, startTime, comp, seg, time)
    shortT = shortT(:)'; longT = longT(:)';
    for t = shortT
        dur = ET(t) / Speed(vm);
        startTime(t) = time;
        seg(end+1,:) = [t vm time time+dur]; %#ok<AGROW>
        time = time + dur;
        comp(t) = time;
    end
    remT  = ET(longT) / Speed(vm);
    first = true(1, numel(longT));
    while any(remT > 1e-10)
        for j = 1:numel(longT)
            if remT(j) <= 1e-10, continue; end
            t = longT(j);
            if first(j), startTime(t) = time; first(j) = false; end
            slice = min(quantum, remT(j));
            seg(end+1,:) = [t vm time time+slice]; %#ok<AGROW>
            time = time + slice;
            remT(j) = remT(j) - slice;
            if remT(j) <= 1e-10, comp(t) = time; end
        end
    end
end

% ---------------- Metrics (identical definitions for every algorithm) -----
function R = calculate_metrics(T, V, vmAssigned, startTime, comp, seg, order)
    n = numel(T.ET); m = V.m;
    proc       = T.ET ./ V.Speed(vmAssigned);
    turnaround = comp - T.AT;
    waiting    = turnaround - proc;          % includes waits between RR turns
    response   = startTime - T.AT;

    busy = zeros(1,m);
    for vm = 1:m
        rows = seg(:,2) == vm;
        busy(vm) = sum(seg(rows,4) - seg(rows,3));
    end

    slowdown = turnaround ./ proc;
    high = T.HCF >= T.hcfThreshold;

    R.avgWaiting        = mean(waiting);
    R.avgTurnaround     = mean(turnaround);
    R.avgExecution      = mean(proc);
    R.avgResponse       = mean(response);
    R.makespan          = max(comp);
    R.utilization       = 100 * sum(busy) / (m * max(comp));
    R.totalCost         = sum(proc .* V.Rate(vmAssigned));
    R.fairness          = sum(slowdown)^2 / (n * sum(slowdown.^2));
    if any(high), R.avgTurnaroundHigh = mean(turnaround(high));
    else,         R.avgTurnaroundHigh = NaN; end

    R.order = order; R.vmAssigned = vmAssigned;
    R.startTime = startTime; R.completionTime = comp;
    R.seg = seg; R.busy = busy;
end

% ---------------- Helpers: tables, plots, saving --------------------------
function Tbl = results_table(names, Rs)
    Tbl = table(names(:), [Rs.avgWaiting]', [Rs.avgTurnaround]', [Rs.avgExecution]', ...
        [Rs.avgResponse]', [Rs.makespan]', [Rs.utilization]', [Rs.totalCost]', ...
        [Rs.fairness]', [Rs.avgTurnaroundHigh]', ...
        'VariableNames', {'Algorithm','AvgWaiting','AvgTurnaround','AvgExecution', ...
        'AvgResponse','Makespan','Utilization','TotalCost','Fairness','HighTierTurnaround'});
end

function bar_panel(vals, names, ttl, ylab)
    bar(vals); title(ttl); ylabel(ylab); grid on;
    set(gca,'XTick',1:numel(vals),'XTickLabel',names);
    xtickangle(25);
end

function fig = plot_gantt(R, T, nVM, ttl)
    fig = figure('Name', ttl, 'Position', [50 50 1200 450]);
    hold on;
    cmap = hsv(numel(T.ET)) * 0.6 + 0.4;       % pastel colors
    for r = 1:size(R.seg,1)
        t = R.seg(r,1); vm = R.seg(r,2); s = R.seg(r,3); e = R.seg(r,4);
        if T.HCF(t) >= T.hcfThreshold
            ec = 'r'; lw = 2;
        else
            ec = 'k'; lw = 0.5;
        end
        rectangle('Position',[s vm-0.4 e-s 0.8], 'FaceColor',cmap(t,:), ...
                  'EdgeColor',ec, 'LineWidth',lw);
        if e - s >= 0.6
            text(s+(e-s)/2, vm, sprintf('T%d',t), ...
                 'HorizontalAlignment','center','FontSize',7);
        end
    end
    ylim([0.4 nVM+0.6]); xlim([0 R.makespan*1.02]);
    yticks(1:nVM); yticklabels(compose('M%d',1:nVM));
    set(gca,'YDir','reverse');
    xlabel('Time'); ylabel('Virtual machine'); title(ttl); grid on; box on;
end

function save_fig(fig, path)
    try
        exportgraphics(fig, path, 'Resolution', 300);   % R2020a+
    catch
        saveas(fig, path);
    end
end