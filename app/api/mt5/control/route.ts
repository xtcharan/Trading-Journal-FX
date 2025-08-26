import { NextRequest, NextResponse } from 'next/server';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';

// Store the MT5 connector process
let mt5Process: ChildProcess | null = null;
let processStatus = {
  running: false,
  pid: null as number | null,
  startTime: null as string | null,
  lastOutput: [] as string[]
};

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    switch (action) {
      case 'start':
        return handleStartConnector();
      case 'stop':
        return handleStopConnector();
      case 'status':
        return handleGetStatus();
      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: start, stop, or status' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('MT5 Control API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return handleGetStatus();
}

function handleStartConnector() {
  if (mt5Process && !mt5Process.killed) {
    return NextResponse.json({
      success: false,
      message: 'MT5 connector is already running',
      status: processStatus
    });
  }

  try {
    // Get the project root directory
    const projectRoot = process.cwd();
    const scriptPath = path.join(projectRoot, 'scripts', 'mt5_connector.py');

    console.log('🚀 Starting MT5 connector:', scriptPath);

    // Spawn the Python process with UTF-8 encoding
    mt5Process = spawn('python', [scriptPath, '--console'], {
      cwd: projectRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8'
      }
    });

    processStatus = {
      running: true,
      pid: mt5Process.pid || null,
      startTime: new Date().toISOString(),
      lastOutput: []
    };

    // Handle process output
    mt5Process.stdout?.on('data', (data) => {
      const output = data.toString();
      console.log('MT5 Output:', output);
      processStatus.lastOutput.push(`[OUT] ${output.trim()}`);
      // Keep only last 10 lines
      if (processStatus.lastOutput.length > 10) {
        processStatus.lastOutput = processStatus.lastOutput.slice(-10);
      }
    });

    mt5Process.stderr?.on('data', (data) => {
      const error = data.toString();
      console.error('MT5 Error:', error);
      processStatus.lastOutput.push(`[ERR] ${error.trim()}`);
      if (processStatus.lastOutput.length > 10) {
        processStatus.lastOutput = processStatus.lastOutput.slice(-10);
      }
    });

    // Handle process exit
    mt5Process.on('close', (code) => {
      console.log(`MT5 connector process exited with code ${code}`);
      processStatus.running = false;
      processStatus.lastOutput.push(`[SYS] Process exited with code ${code}`);
      mt5Process = null;
    });

    mt5Process.on('error', (error) => {
      console.error('MT5 connector process error:', error);
      processStatus.running = false;
      processStatus.lastOutput.push(`[SYS] Process error: ${error.message}`);
      mt5Process = null;
    });

    return NextResponse.json({
      success: true,
      message: 'MT5 connector started successfully',
      status: processStatus
    });

  } catch (error) {
    console.error('Failed to start MT5 connector:', error);
    return NextResponse.json({
      success: false,
      message: `Failed to start MT5 connector: ${error instanceof Error ? error.message : 'Unknown error'}`,
      status: processStatus
    }, { status: 500 });
  }
}

function handleStopConnector() {
  if (!mt5Process || mt5Process.killed) {
    return NextResponse.json({
      success: false,
      message: 'MT5 connector is not running',
      status: processStatus
    });
  }

  try {
    mt5Process.kill('SIGTERM');
    processStatus.running = false;
    processStatus.lastOutput.push('[SYS] Process terminated by user');
    
    return NextResponse.json({
      success: true,
      message: 'MT5 connector stopped successfully',
      status: processStatus
    });
  } catch (error) {
    console.error('Failed to stop MT5 connector:', error);
    return NextResponse.json({
      success: false,
      message: `Failed to stop MT5 connector: ${error instanceof Error ? error.message : 'Unknown error'}`,
      status: processStatus
    }, { status: 500 });
  }
}

function handleGetStatus() {
  // Update running status based on actual process state
  if (mt5Process && mt5Process.killed) {
    processStatus.running = false;
  }

  return NextResponse.json({
    success: true,
    status: processStatus,
    message: processStatus.running ? 'MT5 connector is running' : 'MT5 connector is not running'
  });
}
