import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, RotateCcw, Users, TrendingUp, DollarSign, Clock, Plus, Zap } from 'lucide-react';
import './App.css';

const API_BASE = 'http://127.0.0.1:8000';

const AGENTS = [
  { id: 1, name: "Lead Intake & Identity", endpoint: "intake", stage: 1, description: "Validates SSN, driver's license, ZIP code, OFAC screening" },
  { id: 2, name: "Customer Profiling", endpoint: "profiling", stage: 2, description: "Uses FICO score, income, employment, household size" },
  { id: 3, name: "Lead Qualification", endpoint: "qualification", stage: 3, description: "Scores leads for product eligibility" },
  { id: 4, name: "Product Recommendation", endpoint: "recommendations", stage: 4, description: "Suggests banking products" },
  { id: 5, name: "Lead Assignment", endpoint: "assignment", stage: 5, description: "Routes leads to branch staff, RM, or digital team" },
  { id: 6, name: "Engagement Tracking", endpoint: "engagement", stage: 6, description: "Monitors interactions" },
  { id: 7, name: "Quote & Offer", endpoint: "quote", stage: 7, description: "Generates personalized offers" },
  { id: 8, name: "Referral & Campaign", endpoint: "referral", stage: 8, description: "Tracks referrals and promotions" },
  { id: 9, name: "Predictive Analytics", endpoint: "analytics", stage: 9, description: "Forecasts conversion, churn, upsell" }
];

function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [processedLeads, setProcessedLeads] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [metrics, setMetrics] = useState({ totalProcessed: 0, qualifiedLeads: 0, quotesGenerated: 0, avgProcessTime: 0 });
  const [allLeads, setAllLeads] = useState([]);
  const [newLeadForm, setNewLeadForm] = useState({ name: '', fico_score: '', annual_income: '', zip_code: '', product_interest: 'Credit Card' });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [processingLeads, setProcessingLeads] = useState(new Map());

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API_BASE}/leads`);
      setAllLeads(response.data);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const createSampleLead = async () => {
    try {
      const response = await axios.post(`${API_BASE}/leads/sample`);
      log(`✅ Sample lead created with ID: ${response.data.lead_id}`, 'success');
      fetchLeads();
      return response.data.lead_id;
    } catch (error) {
      log(`❌ Error creating sample lead: ${error.message}`, 'error');
      return null;
    }
  };

  const createCustomLead = async (leadData) => {
    try {
      const response = await axios.post(`${API_BASE}/leads/create`, leadData);
      log(`✅ Custom lead created: ${response.data.name} (ID: ${response.data.id})`, 'success');
      fetchLeads();
      return response.data.id;
    } catch (error) {
      log(`❌ Error creating custom lead: ${error.message}`, 'error');
      return null;
    }
  };

  const log = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setActivityLog(prev => [...prev.slice(-49), { timestamp, message, type }]);
  };

  const setLeadProcessing = (leadId, leadName, activeAgents = []) => {
    setProcessingLeads(prev => {
      const newMap = new Map(prev);
      if (activeAgents.length > 0) {
        newMap.set(leadId, { leadName, activeAgents });
      } else {
        newMap.delete(leadId);
      }
      return newMap;
    });
  };

  const processLead = async (lead) => {
    const startTime = Date.now();
    log(`🚀 Processing lead: ${lead.name} (ID: ${lead.id})`, 'info');

    try {
      // Show agents processing sequentially
      for (let i = 0; i < AGENTS.length; i++) {
        const agent = AGENTS[i];
        
        // Set this agent as active
        setLeadProcessing(lead.id, lead.name, [agent.id]);
        log(`⚡ ${agent.name} started for ${lead.name}`, 'info');
        
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 800));
        
        log(`✅ ${agent.name} completed for ${lead.name}`, 'success');
      }

      // Clear processing status
      setLeadProcessing(lead.id, lead.name, []);

      // Get results from backend
      const response = await axios.post(`${API_BASE}/leads/${lead.id}/full-orchestrate`, {});
      const result = response.data;
      const processTime = (Date.now() - startTime) / 1000;

      const processedLead = {
        lead_id: lead.id,
        lead_data: lead,
        ...result,
        processTime,
        timestamp: new Date().toLocaleTimeString()
      };

      setProcessedLeads(prev => [processedLead, ...prev.slice(0, 9)]);

      // Update metrics
      setMetrics(prev => ({
        totalProcessed: prev.totalProcessed + 1,
        qualifiedLeads: prev.qualifiedLeads + (result.qualification?.classification === 'Hot' ? 1 : 0),
        quotesGenerated: prev.quotesGenerated + (result.quote_offer ? 1 : 0),
        avgProcessTime: ((prev.avgProcessTime * prev.totalProcessed) + processTime) / (prev.totalProcessed + 1)
      }));

      log(`✅ Lead ${lead.name} processed successfully in ${processTime.toFixed(1)}s`, 'success');
      log(`📊 Classification: ${result.qualification.classification}, Score: ${result.qualification.score}`, 'info');
      if (result.quote_offer) {
        log(`💰 Quote: $${result.quote_offer.loan_amount.toLocaleString()} at ${result.quote_offer.apr}% APR`, 'info');
      }

    } catch (error) {
      log(`❌ Error processing lead ${lead.name}: ${error.message}`, 'error');
      setLeadProcessing(lead.id, lead.name, []);
    }
  };

  const runDemo = async () => {
    setIsRunning(true);
    log('🚀 Starting AI Multi-Agent Lead Management Demo', 'info');

    try {
      // Get fresh leads
      const response = await axios.get(`${API_BASE}/leads`);
      let leadsToProcess = response.data;
      setAllLeads(response.data);

      if (leadsToProcess.length === 0) {
        log('📝 No leads found, creating sample leads...', 'info');
        for (let i = 0; i < 3; i++) {
          await createSampleLead();
        }
        const newResponse = await axios.get(`${API_BASE}/leads`);
        leadsToProcess = newResponse.data;
        setAllLeads(newResponse.data);
      }

      log(`📊 Found ${leadsToProcess.length} leads to process`, 'info');

      // Process leads one by one with visual feedback
      const leadsToDemo = leadsToProcess.slice(0, 3); // Limit to 3 leads for better demo
      
      for (const lead of leadsToDemo) {
        const startTime = Date.now();
        log(`🚀 Processing lead: ${lead.name} (ID: ${lead.id})`, 'info');

        try {
          // Show agents processing sequentially with visual feedback
          for (let i = 0; i < AGENTS.length; i++) {
            const agent = AGENTS[i];
            
            // Set this agent as active
            setLeadProcessing(lead.id, lead.name, [agent.id]);
            log(`⚡ ${agent.name} started for ${lead.name}`, 'info');
            
            // Processing time for realistic demo (3-5 seconds per agent)
            const processingTime = 3000 + Math.random() * 2000; // 3-5 seconds
            await new Promise(resolve => setTimeout(resolve, processingTime));
            
            log(`✅ ${agent.name} completed for ${lead.name}`, 'success');
          }

          // Clear processing status before API call
          setLeadProcessing(lead.id, lead.name, []);
          
          // Delay to show completion
          await new Promise(resolve => setTimeout(resolve, 1000));

          // Get results from backend
          const apiResponse = await axios.post(`${API_BASE}/leads/${lead.id}/full-orchestrate`, {});
          const result = apiResponse.data;
          const processTime = (Date.now() - startTime) / 1000;

          const processedLead = {
            lead_id: lead.id,
            lead_data: lead,
            ...result,
            processTime,
            timestamp: new Date().toLocaleTimeString()
          };

          setProcessedLeads(prev => [processedLead, ...prev.slice(0, 9)]);

          // Update metrics
          setMetrics(prev => ({
            totalProcessed: prev.totalProcessed + 1,
            qualifiedLeads: prev.qualifiedLeads + (result.qualification?.classification === 'Hot' ? 1 : 0),
            quotesGenerated: prev.quotesGenerated + (result.quote_offer ? 1 : 0),
            avgProcessTime: ((prev.avgProcessTime * prev.totalProcessed) + processTime) / (prev.totalProcessed + 1)
          }));

          log(`✅ Lead ${lead.name} processed successfully in ${processTime.toFixed(1)}s`, 'success');
          log(`📊 Classification: ${result.qualification.classification}, Score: ${result.qualification.score}`, 'info');
          if (result.quote_offer) {
            log(`💰 Quote: $${result.quote_offer.loan_amount.toLocaleString()} at ${result.quote_offer.apr}% APR`, 'info');
          }

        } catch (error) {
          log(`❌ Error processing lead ${lead.name}: ${error.message}`, 'error');
          setLeadProcessing(lead.id, lead.name, []);
        }
        
        // Wait between leads for better visual separation
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

    } catch (error) {
      log(`❌ Demo error: ${error.message}`, 'error');
    } finally {
      // Clear any remaining processing states
      setProcessingLeads(new Map());
      setIsRunning(false);
      log('✨ Demo completed!', 'success');
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    const leadData = {
      ...newLeadForm,
      fico_score: parseInt(newLeadForm.fico_score),
      annual_income: parseInt(newLeadForm.annual_income)
    };
    
    const leadId = await createCustomLead(leadData);
    if (leadId) {
      setNewLeadForm({ name: '', fico_score: '', annual_income: '', zip_code: '', product_interest: 'Credit Card' });
      setShowCreateForm(false);
    }
  };

  const resetDemo = () => {
    setIsRunning(false);
    setProcessedLeads([]);
    setActivityLog([]);
    setMetrics({ totalProcessed: 0, qualifiedLeads: 0, quotesGenerated: 0, avgProcessTime: 0 });
    setProcessingLeads(new Map());
    log('🔄 System reset', 'info');
  };

  return (
    <div className="app">
      <div className="container">
        <div className="header">
          <h1>🤖 AI Multi-Agent Lead Management System</h1>
          <p>Real-time simulation of 9 AI agents processing banking leads through complete lifecycle</p>
        </div>

        <div className="controls">
          <button className="btn btn-primary" onClick={runDemo} disabled={isRunning}>
            <Play size={16} /> {isRunning ? 'Processing...' : 'Start Auto Demo'}
          </button>
          <button className="btn btn-secondary" onClick={() => setShowCreateForm(!showCreateForm)}>
            <Plus size={16} /> Create Lead
          </button>
          <button className="btn btn-secondary" onClick={createSampleLead}>
            <Zap size={16} /> Quick Sample
          </button>
          <button className="btn btn-secondary" onClick={resetDemo}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>

        {showCreateForm && (
          <div className="create-form">
            <h3>Create New Lead</h3>
            <form onSubmit={handleCreateLead}>
              <div className="form-grid">
                <input type="text" placeholder="Full Name" value={newLeadForm.name} onChange={(e) => setNewLeadForm({...newLeadForm, name: e.target.value})} required />
                <input type="number" placeholder="FICO Score (300-850)" value={newLeadForm.fico_score} onChange={(e) => setNewLeadForm({...newLeadForm, fico_score: e.target.value})} min="300" max="850" required />
                <input type="number" placeholder="Annual Income" value={newLeadForm.annual_income} onChange={(e) => setNewLeadForm({...newLeadForm, annual_income: e.target.value})} required />
                <input type="text" placeholder="ZIP Code" value={newLeadForm.zip_code} onChange={(e) => setNewLeadForm({...newLeadForm, zip_code: e.target.value})} required />
                <select value={newLeadForm.product_interest} onChange={(e) => setNewLeadForm({...newLeadForm, product_interest: e.target.value})}>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Mortgage">Mortgage</option>
                  <option value="Auto Loan">Auto Loan</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Wealth Management">Wealth Management</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Create Lead</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon"><Users size={24} /></div>
            <div className="metric-label">Total Processed</div>
            <div className="metric-value">{metrics.totalProcessed}</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><TrendingUp size={24} /></div>
            <div className="metric-label">Qualified Leads</div>
            <div className="metric-value">{metrics.qualifiedLeads}</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><DollarSign size={24} /></div>
            <div className="metric-label">Quotes Generated</div>
            <div className="metric-value">{metrics.quotesGenerated}</div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><Clock size={24} /></div>
            <div className="metric-label">Avg Process Time</div>
            <div className="metric-value">{metrics.avgProcessTime.toFixed(1)}s</div>
          </div>
        </div>

        <div className="main-grid">
          <div className="activity-log">
            <h2>📝 Activity Log</h2>
            <div className="log-container">
              {activityLog.length === 0 ? (
                <div className="empty-state">Waiting to start...</div>
              ) : (
                activityLog.map((entry, index) => (
                  <div key={index} className={`log-entry ${entry.type}`}>
                    <span className="log-timestamp">{entry.timestamp}</span>
                    <span>{entry.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {processingLeads.size > 0 && (
          <div className="processing-leads-section">
            <h2>🔥 Currently Processing Leads</h2>
            <div className="processing-leads-grid">
              {Array.from(processingLeads.entries()).map(([leadId, data]) => {
                const lead = allLeads.find(l => l.id === parseInt(leadId));
                return (
                  <div key={leadId} className="processing-lead-card">
                    <div className="processing-lead-header">
                      <h3>{data.leadName}</h3>
                      <div className="lead-details">
                        <span>FICO: {lead?.fico_score}</span>
                        <span>Income: ${lead?.annual_income?.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="processing-agents">
                      {data.activeAgents.map(agentId => {
                        const agent = AGENTS.find(a => a.id === agentId);
                        return (
                          <div key={agentId} className="processing-agent-item">
                            <div className="agent-status-indicator active">⚡</div>
                            <span className="agent-name-small">{agent?.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="agents-section">
          <h2>AI Agents Overview</h2>
          <div className="agents-grid">
            {AGENTS.map(agent => {
              const isActive = Array.from(processingLeads.values()).some(data => 
                data.activeAgents.includes(agent.id)
              );
              
              return (
                <div key={agent.id} className={`agent-card ${isActive ? 'active' : ''}`}>
                  <div className="agent-header">
                    <div className="agent-name">{agent.name}</div>
                    <div className="agent-status">
                      <span className="status-icon">{isActive ? '⚡' : '⏱️'}</span>
                      <span className="status-text">{isActive ? 'Active' : 'Idle'}</span>
                    </div>
                  </div>
                  <div className="agent-desc">{agent.description}</div>
                  {isActive && (
                    <div className="agent-working-on">
                      <strong>Working on:</strong> {
                        Array.from(processingLeads.entries())
                          .filter(([_, data]) => data.activeAgents.includes(agent.id))
                          .map(([leadId, data]) => `${data.leadName} (ID: ${leadId})`)
                          .join(', ')
                      }
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="processed-leads">
          <h2>📈 Processed Leads History</h2>
          <div className="table-container">
            <table className="leads-table">
              <thead>
                <tr>
                  <th>Lead Name</th>
                  <th>Classification</th>
                  <th>Score</th>
                  <th>Assignment</th>
                  <th>Quote</th>
                  <th>Product Suggestions</th>
                  <th>Process Time</th>
                </tr>
              </thead>
              <tbody>
                {processedLeads.length === 0 ? (
                  <tr><td colSpan="7" className="empty-state">No leads processed yet</td></tr>
                ) : (
                  processedLeads.map((lead, index) => (
                    <tr key={index}>
                      <td>{lead.lead_data?.name || `Lead ${lead.lead_id}`}</td>
                      <td>
                        <span className={`badge badge-${lead.qualification?.classification?.toLowerCase() || 'unknown'}`}>
                          {lead.qualification?.classification || 'N/A'}
                        </span>
                      </td>
                      <td>{lead.qualification?.score || 'N/A'}</td>
                      <td>{lead.assignment?.assigned_to || 'N/A'}</td>
                      <td>{lead.quote_offer?.loan_amount ? `$${lead.quote_offer.loan_amount.toLocaleString()} @ ${lead.quote_offer.apr}% APR` : 'N/A'}</td>
                      <td>{lead.product_recommendation?.recommendations ? lead.product_recommendation.recommendations.join(', ') : 'N/A'}</td>
                      <td>{lead.processTime?.toFixed(1)}s</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="all-leads">
          <h2>📋 All Leads in Database</h2>
          <div className="table-container">
            <table className="leads-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>FICO Score</th>
                  <th>Income</th>
                  <th>ZIP Code</th>
                  <th>Product Interest</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allLeads.length === 0 ? (
                  <tr><td colSpan="7" className="empty-state">No leads in database</td></tr>
                ) : (
                  allLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td>{lead.id}</td>
                      <td>{lead.name}</td>
                      <td>{lead.fico_score}</td>
                      <td>${lead.annual_income.toLocaleString()}</td>
                      <td>{lead.zip_code}</td>
                      <td>{lead.product_interest}</td>
                      <td>
                        <button className="btn-small btn-primary" onClick={() => processLead(lead)} disabled={isRunning}>
                          Process
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;