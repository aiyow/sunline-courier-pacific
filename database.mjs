// Standalone local adapter for Node 22.13+ using the same migrations as the hosted game.
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(fs.readFileSync('drizzle/0000_lobbies.sql','utf8'))
export const DB={
 prepare(sql){return {bind(...args){return ()=>({results:sqlite.prepare(sql).all(...args)})}}},
 batch(queries){
  sqlite.exec('BEGIN')
  try{const results=queries.map(q=>q());sqlite.exec('COMMIT');return results}
  catch(e){sqlite.exec('ROLLBACK');throw e}
 }
}
