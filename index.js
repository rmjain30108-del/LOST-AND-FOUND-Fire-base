'use strict';

const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { compareCharacteristics } = require('./matching');

initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 3 });
const db = getFirestore();

/**
 * The browser writes the public report and private reportDetails in one batch.
 * This trigger compares private characteristics on the server, then writes
 * a notification only to the owner of the lost report.
 */
exports.matchCampusReport = onDocumentCreated(
  { document: 'reports/{reportId}', retry: true },
  async (event) => {
    const reportSnapshot = event.data;
    if (!reportSnapshot) return;

    const newReportId = event.params.reportId;
    const newReport = reportSnapshot.data();
    if (!newReport || newReport.status !== 'open' || !['lost', 'found'].includes(newReport.type)) return;

    const ownDetailsSnapshot = await db.collection('reportDetails').doc(newReportId).get();
    if (!ownDetailsSnapshot.exists) {
      console.error(`Private details missing for report ${newReportId}`);
      return;
    }
    const ownDetails = ownDetailsSnapshot.data();

    // One indexed equality filter keeps the query simple; type/status are checked below.
    const possibleReports = await db.collection('reports')
      .where('category', '==', newReport.category)
      .get();

    for (const candidateSnapshot of possibleReports.docs) {
      if (candidateSnapshot.id === newReportId) continue;
      const candidate = candidateSnapshot.data();
      if (candidate.status !== 'open') continue;
      if (candidate.type === newReport.type) continue;
      if (!['lost', 'found'].includes(candidate.type)) continue;
      // Do not notify someone about a match between their own two reports.
      if (candidate.ownerId === newReport.ownerId) continue;

      const candidateDetailsSnapshot = await db.collection('reportDetails').doc(candidateSnapshot.id).get();
      if (!candidateDetailsSnapshot.exists) continue;
      const candidateDetails = candidateDetailsSnapshot.data();

      const lostReport = newReport.type === 'lost' ? newReport : candidate;
      const foundReport = newReport.type === 'found' ? newReport : candidate;
      const lostDetails = newReport.type === 'lost' ? ownDetails : candidateDetails;
      const foundDetails = newReport.type === 'found' ? ownDetails : candidateDetails;
      const result = compareCharacteristics(lostDetails.characteristics, foundDetails.characteristics);
      if (result.count < 4) continue;

      const lostId = newReport.type === 'lost' ? newReportId : candidateSnapshot.id;
      const foundId = newReport.type === 'found' ? newReportId : candidateSnapshot.id;
      const notificationId = `${lostId}_${foundId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const notification = {
        targetOwnerId: lostReport.ownerId,
        lostItemId: lostId,
        foundItemId: foundId,
        lostItemTitle: lostReport.title,
        lostReporterName: lostReport.reporter || 'Campus member',
        foundItemTitle: foundReport.title,
        finderName: foundReport.reporter || 'Campus member',
        foundLocation: foundReport.location || 'Campus location not provided',
        matchCount: result.count,
        createdAt: new Date().toISOString(),
        read: false
      };

      try {
        // Deterministic ID makes trigger retries idempotent.
        await db.collection('notifications').doc(notificationId).create(notification);
        console.info(`Created match notification ${notificationId}`);
      } catch (error) {
        if (error.code !== 6 && error.code !== 'already-exists') throw error;
      }
    }
  }
);
