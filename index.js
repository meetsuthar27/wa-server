const express = require('express');
const app = express();
app.use(express.json());

const cors = require('cors');
app.use(cors()); // Allow connections from anywhere

// This is our in-memory database
// Instead of one command, we hold a LIST of commands
let commandQueue = []; 

// --- 1. ADMIN ENDPOINT (Use this to send messages) ---
// Call this from Postman or Curl to "inject" a new command
app.post('/admin/add-command', (req, res) => {
	const { token, number, message } = req.body;
	
	// Create a unique ID for this command
	const newCommand = {
		id: Date.now(), // Uses current time as a random ID
		targetToken: token,
		data: {
			id: Date.now(),
			number: number,
			message: message
		}
	};

	commandQueue.push(newCommand);
	console.log(`[Admin] Added new command for ${token}: "${message}"`);
	res.json({ status: 'success', commandId: newCommand.id });
});

// --- 2. CLIENT ENDPOINT (Electron polls this) ---
app.get('/get-command', (req, res) => {
	const token = req.query.token;
	
	// Find the FIRST command that matches this token
	const job = commandQueue.find(cmd => cmd.targetToken === token);

	if (job) {
		console.log(`[App] Token [${token}] found a job! ID: ${job.id}`);
		res.json({ status: 'found', data: job.data });
	} else {
		// Only log periodically or it spams console
		// console.log(`[App] Token [${token}] checked (empty)`); 
		res.json({ status: 'empty' });
	}
});

// --- 3. COMPLETION ENDPOINT ---
app.post('/mark-complete', (req, res) => {
	const { token, commandId } = req.body;
	
	// Remove ONLY the command that was just finished
	const initialLength = commandQueue.length;
	commandQueue = commandQueue.filter(cmd => cmd.data.id !== commandId);
	
	if (commandQueue.length < initialLength) {
		console.log(`[App] Command ${commandId} marked complete by ${token}`);
	}
	
	res.json({ success: true });
});

// Listen on 0.0.0.0 so other PCs can connect if firewall allows
const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});